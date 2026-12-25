import type { HoldReason } from '$lib/runs/run.types';

export enum AlertKind {
  APPEARED = 'appeared',
  CHANGED = 'changed',
  GONE = 'gone',
  HELD = 'held',
}

export type AlertType = {
  address: string;
  at: number;
  id: string;
} & ({
  // ! Short excerpts around the first difference; `null` when there is no text to show.
  after: string | null;
  before: string | null;
  kind: AlertKind.CHANGED;
  // ! `null` for the whole page.
  label: string | null;
} | {
  kind: AlertKind.APPEARED | AlertKind.GONE;
  word: string;
} | {
  kind: AlertKind.HELD;
  reason: HoldReason;
  status: number | null;
});
