export enum EngineFailure {
  NO_ACCESS = 'no-access',
  NO_TAB = 'no-tab',
  // ! The browser's own pages and its store.
  RESTRICTED = 'restricted',
}

export class EngineError extends Error {
  readonly failure: EngineFailure;

  constructor(failure: EngineFailure, options?: ErrorOptions) {
    super(`Engine ${failure}`, options);
    this.name = 'EngineError';
    this.failure = failure;
  }
}
