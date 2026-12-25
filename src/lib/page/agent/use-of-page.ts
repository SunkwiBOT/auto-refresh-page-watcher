const REPORT_INTERVAL_MS = 1000;

// ! Pressed on the way to a shortcut of the browser or of another program.
const MODIFIERS: ReadonlySet<string> = new Set([
  'Alt',
  'AltGraph',
  'CapsLock',
  'Control',
  'Meta',
  'OS',
  'Shift',
]);

export type UseListenerType = {
  stop: () => void;
};

type UseOptionsType = {
  // ! The presses that choose an element answer the extension: told late, they would put the resumed timer at rest.
  isPicking: () => boolean;
  // ! At the press or the turn of the wheel itself, before the page answers it.
  onPress: () => void;
  // ! At most once in each interval: the last press counts as much as the first.
  onUse: () => void;
  ownHost: () => Element | null;
};

export const listenToUse = ({
  isPicking,
  onPress,
  onUse,
  ownHost,
}: UseOptionsType): UseListenerType => {
  let toldAt = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tell = (): void => {
    timer = undefined;
    toldAt = performance.now();
    onUse();
  };

  const handle = (event: Event): void => {
    const isModifier = event instanceof KeyboardEvent && MODIFIERS.has(event.key);

    if (!event.isTrusted || isModifier || event.target === ownHost() || isPicking()) {
      return;
    }

    onPress();

    // ! Some pages draw more as they are scrolled. Reading a page is no reason to put its timer at rest.
    if (event.type === 'wheel') {
      return;
    }

    const wait = toldAt + REPORT_INTERVAL_MS - performance.now();

    // ! At once when nothing was told lately: a press can take the page away.
    if (wait <= 0) {
      tell();
    } else {
      timer ??= setTimeout(tell, wait);
    }
  };

  const listening = new AbortController();

  for (const type of [
    'keydown',
    'pointerdown',
    'wheel',
  ]) {
    addEventListener(type, handle, {
      capture: true,
      passive: true,
      signal: listening.signal,
    });
  }

  return {
    stop: () => {
      clearTimeout(timer);
      listening.abort();
    },
  };
};
