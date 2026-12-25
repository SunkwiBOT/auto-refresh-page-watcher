import {
  type ContentType,
  FindingKind,
  type FindingType,
  type PillPositionType,
  type SnapshotType,
} from '$lib/page/page.types';
import {
  type PickedElementType,
  WatchMode,
  type WatchType,
} from '$lib/plans/plan.types';
import {
  EXCERPT_LIMIT,
  normalizeText,
  TEXT_LIMIT,
} from '$lib/watch/text.utils';

// ! A page that took over its own process can say anything in the name of our script: only the shape
// and the size of what was asked for is kept.

const LONGEST_SELECTOR = 2000;
const LONGEST_LABEL = 200;
const LONGEST_MARK = 20;

const cut = (text: unknown, length: number): string => typeof text === 'string' ? text.slice(0, length) : '';

const readExcerpt = (text: unknown): string | null => typeof text === 'string' ? cut(text, EXCERPT_LIMIT) : null;

const EXPECTED_FINDINGS: Readonly<Record<WatchMode, FindingKind>> = {
  [WatchMode.APPEAR]: FindingKind.APPEARED,
  [WatchMode.CHANGE]: FindingKind.CHANGED,
  [WatchMode.GONE]: FindingKind.GONE,
};

export const readFinding = (finding: FindingType, {
  mode,
  words,
}: WatchType): FindingType | null => {
  if (finding.kind !== EXPECTED_FINDINGS[mode]) {
    return null;
  }

  if (finding.kind === FindingKind.CHANGED) {
    return {
      after: readExcerpt(finding.after),
      before: readExcerpt(finding.before),
      kind: finding.kind,
    };
  }

  return words.includes(finding.word)
    ? {
        kind: finding.kind,
        word: finding.word,
      }
    : null;
};

const readContent = (content: ContentType | null): ContentType | null => content && {
  mark: cut(content.mark, LONGEST_MARK),
  text: cut(content.text, TEXT_LIMIT),
};

export const readSnapshot = ({
  isDoubtful,
  known,
  missing,
  reference,
}: SnapshotType, {
  mode,
  words,
}: WatchType): SnapshotType => ({
  isDoubtful: Boolean(isDoubtful),
  known: words.filter((word) => known.includes(word)),
  missing: words.filter((word) => missing.includes(word)),
  reference: mode === WatchMode.CHANGE ? readContent(reference) : null,
});

export const readPosition = ({
  isAtBottom,
  isAtRight,
  x,
  y,
}: PillPositionType): PillPositionType | null => Number.isFinite(x) && Number.isFinite(y)
  ? {
      isAtBottom: Boolean(isAtBottom),
      isAtRight: Boolean(isAtRight),
      x,
      y,
    }
  : null;

export const readElement = ({
  label,
  selector,
}: Pick<PickedElementType, 'label' | 'selector'>, address: string): PickedElementType => ({
  address,
  label: normalizeText(cut(label, LONGEST_LABEL)),
  selector: cut(selector, LONGEST_SELECTOR),
});
