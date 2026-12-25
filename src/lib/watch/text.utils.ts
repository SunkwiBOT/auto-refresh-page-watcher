// ! Kept for each tab, in the 10 MB the browser gives to the memory of the whole extension.
export const TEXT_LIMIT = 30_000;

const SPACES = /\s+/gu;
// ! Nobody sees them: they part the letters of a word, and turn over the sentence a text is quoted in.
const DIRECTION_MARKS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu;

// ! Well formed: the browser's messages and storage would replace the rest, and the text would look changed.
export const normalizeText = (text: string): string => text
  .replaceAll(DIRECTION_MARKS, '')
  .replaceAll(SPACES, ' ')
  .trim()
  .toWellFormed();

export const foldCase = (text: string): string => text.toLowerCase();

export const findWords = (text: string, words: string[]): string[] => {
  const folded = foldCase(text);

  return words.filter((word) => {
    const wanted = foldCase(normalizeText(word));

    return wanted !== '' && folded.includes(wanted);
  });
};

// ! FNV-1a: only to tell two contents apart.
export const hashText = (text: string): string => {
  let hash = 0x81_1C_9D_C5;

  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01_00_01_93);
  }

  return (hash >>> 0).toString(36);
};

const EXCERPT_LENGTH = 80;
const EXCERPT_LEAD = 24;
const ELLIPSIS = '…';
export const EXCERPT_LIMIT = EXCERPT_LENGTH + 2 * ELLIPSIS.length;

const findFirstDifference = (one: string, other: string): number => {
  const length = Math.min(one.length, other.length);
  let index = 0;

  while (index < length && one[index] === other[index]) {
    index += 1;
  }

  return index;
};

const cutAround = (text: string, position: number): string | null => {
  if (text === '') {
    return null;
  }

  // ! Whole words: from the last space before, unless one word fills it all.
  const lead = Math.max(0, position - EXCERPT_LEAD);
  const space = lead === 0 ? -1 : text.indexOf(' ', lead);
  const start = space === -1 || space >= position ? lead : space + 1;
  const end = start + EXCERPT_LENGTH;

  return `${start > 0 ? ELLIPSIS : ''}${text.slice(start, end).trim()}${end < text.length ? ELLIPSIS : ''}`.toWellFormed();
};

export type ExcerptsType = {
  after: string | null;
  before: string | null;
};

export const excerptDifference = (before: string, after: string): ExcerptsType => {
  const foldedBefore = foldCase(before);
  const foldedAfter = foldCase(after);

  if (foldedBefore === foldedAfter) {
    return {
      after: null,
      before: null,
    };
  }

  const position = findFirstDifference(foldedBefore, foldedAfter);

  return {
    after: cutAround(after, position),
    before: cutAround(before, position),
  };
};
