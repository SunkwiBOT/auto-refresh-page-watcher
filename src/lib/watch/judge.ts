import {
  type ContentType,
  FindingKind,
  type FindingType,
  type LookType,
  type SnapshotType,
} from '$lib/page/page.types';
import { WatchMode } from '$lib/plans/plan.types';

import { excerptDifference, foldCase } from './text.utils';

// ! A page that draws a part of itself again is without it for a moment.
const QUIET_MS = 1500;
const CONTENT = Symbol('content');

type SubjectType = string | typeof CONTENT;

export type MomentType = {
  // ! Loaded long enough ago to have nothing left to draw.
  isDrawn: boolean;
  // ! Just before the page is refreshed.
  isLast: boolean;
  now: number;
};

export type JudgeType = {
  consider: (look: LookType, moment: MomentType) => FindingType[];
  // ! The user acts on the page: what goes or changes from now on is not the site's doing.
  freeze: () => void;
  // ! When what is missing or different will have been so for long enough, `null` when nothing is.
  readDoubtEnd: () => number | null;
  // ! `null` until the first look is over: it only says what was there at the start.
  readSnapshot: () => SnapshotType | null;
};

const EMPTY: ContentType = {
  mark: '',
  text: '',
};

const isSameContent = (one: ContentType, other: ContentType): boolean =>
  one.mark === other.mark && foldCase(one.text) === foldCase(other.text);

// ! One for each document. A word or a content that comes is there for sure. One that is gone may only be late:
// it is believed once the page is surely drawn, or when two pages in a row end without it.
export const createJudge = (mode: WatchMode, former: SnapshotType | null): JudgeType => {
  const doubts = new Map<SubjectType, number>();
  const seen = new Set<string>();
  const told = new Set<SubjectType>();
  let known = new Set(former?.known);
  let missing = new Set(former?.missing);
  let isDoubtful = former?.isDoubtful ?? false;
  let isFrozen = false;
  let isStarted = former !== null;
  let reference = former?.reference ?? null;

  const isProven = (subject: SubjectType, wasDoubtful: boolean, {
    isDrawn,
    isLast,
    now,
  }: MomentType): boolean => {
    const since = doubts.get(subject) ?? now;

    doubts.set(subject, since);

    return (isDrawn && now - since >= QUIET_MS) || (isLast && wasDoubtful);
  };

  const tell = (subject: SubjectType, finding: FindingType): FindingType[] => {
    doubts.delete(subject);

    if (told.has(subject)) {
      return [];
    }

    told.add(subject);

    return [
      finding,
    ];
  };

  const judgeAppeared = (words: string[], {
    isDrawn,
    isLast,
  }: MomentType): FindingType[] => {
    const isNew = (word: string): boolean => !known.has(word);
    const findings = words.filter((word) => isNew(word)).flatMap((word) => tell(word, {
      kind: FindingKind.APPEARED,
      word,
    }));
    const absent = [
      ...known,
    ].filter((word) => !seen.has(word));
    const gone = new Set(absent.filter((word) => isDrawn || (isLast && missing.has(word))));

    known = new Set([
      ...known,
      ...words,
    ].filter((word) => !gone.has(word)));

    if (isDrawn || isLast) {
      missing = new Set(absent.filter((word) => !gone.has(word)));
    }

    return findings;
  };

  const judgeGone = (words: string[], moment: MomentType): FindingType[] => {
    const findings: FindingType[] = [];

    for (const word of known) {
      if (words.includes(word)) {
        doubts.delete(word);
        missing.delete(word);
      } else if (isProven(word, missing.has(word), moment)) {
        known.delete(word);
        findings.push(...tell(word, {
          kind: FindingKind.GONE,
          word,
        }));
      }
    }

    if (moment.isDrawn || moment.isLast) {
      known = new Set([
        ...known,
        ...words,
      ]);
    }

    if (moment.isLast) {
      missing = new Set([
        ...known,
      ].filter((word) => !words.includes(word)));
    }

    return findings;
  };

  const judgeChanged = (content: ContentType, moment: MomentType): FindingType[] => {
    reference ??= content;

    const isDifferent = !isSameContent(reference, content);

    if (!isDifferent) {
      doubts.delete(CONTENT);
      isDoubtful = false;
    } else if (!told.has(CONTENT) && isProven(CONTENT, isDoubtful, moment)) {
      const before = reference;

      reference = content;
      isDoubtful = false;

      return tell(CONTENT, {
        ...excerptDifference(before.text, content.text),
        kind: FindingKind.CHANGED,
      });
    }

    if (moment.isLast) {
      isDoubtful = isDifferent;
    }

    return [];
  };

  const start = ({
    content,
    words,
  }: LookType): void => {
    isStarted = true;
    // ! A word that comes and goes as each page is drawn is not a new one.
    known = new Set(mode === WatchMode.APPEAR ? seen : words);
    reference = content;
  };

  return {
    consider: (look, moment) => {
      const {
        content,
        words,
      } = look;

      for (const word of words) {
        seen.add(word);
      }

      if (isFrozen) {
        return [];
      }

      if (!isStarted) {
        if (moment.isDrawn || moment.isLast) {
          start(look);
        }

        return [];
      }

      switch (mode) {
        case WatchMode.APPEAR:
          return judgeAppeared(words, moment);

        case WatchMode.CHANGE:
          return judgeChanged(content ?? EMPTY, moment);

        case WatchMode.GONE:
          return judgeGone(words, moment);
      }
    },
    freeze: () => {
      isFrozen = mode !== WatchMode.APPEAR;

      if (isFrozen) {
        doubts.clear();
      }
    },
    readDoubtEnd: () => doubts.size === 0 ? null : Math.min(...doubts.values()) + QUIET_MS,
    readSnapshot: () => isStarted
      ? {
          isDoubtful,
          known: [
            ...known,
          ],
          missing: [
            ...missing,
          ],
          reference,
        }
      : null,
  };
};
