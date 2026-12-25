import type { PickedElementType } from '$lib/plans/plan.types';
import { foldCase, normalizeText } from '$lib/watch/text.utils';

import { findArea } from './read-page';

const HIDDEN_TEXT = 'noscript, script, style, template, textarea';
const RANGES_LIMIT = 500;

// ! The site can read the names in use: this one says nothing, and changes with each page.
const HIGHLIGHT_NAME = `h${crypto.getRandomValues(new Uint32Array(4)).join('')}`;

type PieceType = {
  node: Text;
  // ! Where its text starts in the whole one.
  start: number;
  text: string;
};

const SPACES = /\s+/gu;
const SPACE = ' ';

type BlockFinderType = (element: Element) => Element | null;

const createBlockFinder = (): BlockFinderType => {
  const blocks = new Map<Element, Element | null>();

  const find: BlockFinderType = (element) => {
    const known = blocks.get(element);

    if (known !== undefined) {
      return known;
    }

    const isInline = getComputedStyle(element).display.startsWith('inline');
    const block = !isInline ? element : element.parentElement && find(element.parentElement);

    blocks.set(element, block);

    return block;
  };

  return find;
};

const isShownText = (parent: Element): boolean => !parent.closest(HIDDEN_TEXT) && parent.checkVisibility({
  visibilityProperty: true,
});

const collectPieces = (area: Element): PieceType[] => {
  const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
  const findBlock = createBlockFinder();
  const pieces: PieceType[] = [];
  let length = 0;
  let isAfterSpace = true;
  let lastBlock: Element | null = null;

  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement;

    if (!parent || !isShownText(parent)) {
      continue;
    }

    const block = findBlock(parent);
    const folded = foldCase(node.data).replaceAll(SPACES, SPACE);
    const parted = block !== lastBlock && !isAfterSpace && !folded.startsWith(SPACE) ? `${SPACE}${folded}` : folded;
    const text: string = isAfterSpace && parted.startsWith(SPACE) ? parted.slice(1) : parted;

    lastBlock = block;

    if (text !== '') {
      pieces.push({
        node,
        start: length,
        text,
      });
      length += text.length;
      isAfterSpace = text.endsWith(SPACE);
    }
  }

  return pieces;
};

// ! The place in the node of each character of its text: spaces were joined,
// and the lower case of some letters is longer.
const listOffsets = ({
  node: {
    data,
  },
  text,
}: PieceType): Uint32Array => {
  const offsets = new Uint32Array(text.length).fill(data.length);
  let position = 0;
  let isAfterSpace = text.startsWith(SPACE) !== /^\s/u.test(data);

  if (isAfterSpace && text.startsWith(SPACE)) {
    offsets[0] = 0;
    position = 1;
    isAfterSpace = false;
  }

  for (let offset = 0; offset < data.length; offset += 1) {
    const character = data.charAt(offset);
    const isSpace = /\s/u.test(character);

    if (!isSpace || !isAfterSpace) {
      const end = position + (isSpace ? 1 : foldCase(character).length);

      offsets.fill(offset, position, end);
      position = end;
    }

    isAfterSpace = isSpace;
  }

  return offsets;
};

type OffsetFinderType = (piece: PieceType, index: number) => number;

// ! Each node is walked once, however many words are marked in it.
const createOffsetFinder = (): OffsetFinderType => {
  const known = new Map<PieceType, Uint32Array>();

  return (piece, index) => {
    const offsets = known.get(piece) ?? listOffsets(piece);

    known.set(piece, offsets);

    return offsets[index] ?? piece.node.length;
  };
};

const findPiece = (pieces: PieceType[], position: number): PieceType | undefined => {
  let low = 0;
  let high = pieces.length - 1;

  while (low < high) {
    const middle = Math.ceil((low + high) / 2);

    if ((pieces[middle]?.start ?? 0) <= position) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }

  return pieces[low];
};

const findRanges = (pieces: PieceType[], findOffset: OffsetFinderType, text: string, word: string): Range[] => {
  const wanted = foldCase(normalizeText(word));
  const ranges: Range[] = [];
  let position = wanted === '' ? -1 : text.indexOf(wanted);

  while (position !== -1 && ranges.length < RANGES_LIMIT) {
    const last = position + wanted.length - 1;
    const first = findPiece(pieces, position);
    const end = findPiece(pieces, last);

    if (first && end) {
      const range = document.createRange();

      range.setStart(first.node, findOffset(first, position - first.start));
      range.setEnd(end.node, Math.min(end.node.length, findOffset(end, last - end.start) + 1));
      ranges.push(range);
    }

    position = text.indexOf(wanted, position + wanted.length);
  }

  return ranges;
};

// ! Painted by the browser over the text: the document stays as the site made it, but the site can read what is marked.
// Returns the name the style sheet needs, `null` without anything to mark.
export const highlightWords = (area: PickedElementType | null, words: string[]): string | null => {
  const element = findArea(area);

  if (!element) {
    return null;
  }

  const pieces = collectPieces(element);
  const text = pieces.map((piece) => piece.text).join('');
  const findOffset = createOffsetFinder();
  const ranges = words.flatMap((word) => findRanges(pieces, findOffset, text, word));

  if (ranges.length === 0) {
    return null;
  }

  CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(...ranges));
  ranges[0]?.startContainer.parentElement?.scrollIntoView({
    behavior: 'instant',
    block: 'center',
  });

  return HIGHLIGHT_NAME;
};

export const clearHighlight = (): void => {
  CSS.highlights.delete(HIGHLIGHT_NAME);
};
