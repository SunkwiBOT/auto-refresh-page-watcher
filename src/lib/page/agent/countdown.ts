import {
  CountdownShape,
  PageEvent,
  type PageEventType,
  type PageTextsType,
  type PageViewType,
  type PillPositionType,
} from '$lib/page/page.types';
import { RunPhase, type RunStateType } from '$lib/runs/run.types';
import {
  SECOND_MS,
  toClock,
  toSecondsLeft,
} from '$lib/time.utils';

import { createElement } from './create-element';
import { drawIcon, Icon } from './icons';
import {
  isLayerUntouched,
  leaveLayer,
  openLayer,
} from './own-layer';

const MARGIN = 8;
const TIP_ROOM = 44;
const DEFAULT_POSITION: PillPositionType = {
  isAtBottom: true,
  isAtRight: false,
  x: 32,
  y: 24,
};

type SendType = (event: PageEventType) => void;

type ShownType = {
  element: HTMLElement;
  shape: CountdownShape;
  // ! Returns when it has to be drawn again, or `null` when nothing moves.
  // Finding its place makes the browser lay the page out: not at each second.
  update: (view: PageViewType, isPlacing: boolean) => number | null;
};

const readShare = (state: RunStateType, now: number): number => {
  if (state.phase === RunPhase.LOADING) {
    return 0;
  }

  const left = state.phase === RunPhase.COUNTING ? state.dueAt - now : state.leftMs;

  return Math.min(1, Math.max(0, left / state.totalMs));
};

const describeState = (state: RunStateType, texts: PageTextsType, now: number): string => {
  switch (state.phase) {
    case RunPhase.COUNTING:
      return toClock(toSecondsLeft(state.dueAt, now));

    case RunPhase.HELD:
      return texts['page.held'];

    case RunPhase.LOADING:
      return texts['page.loading'];

    case RunPhase.OUTSIDE_HOURS:
      return texts['page.outsideHours'];

    case RunPhase.PAUSED:
      return texts['page.paused'];

    case RunPhase.RESTING:
      return texts['page.resumesIn'].replace('{count}', String(toSecondsLeft(state.resumesAt, now)));
  }
};

const findNextSecond = (state: RunStateType, now: number): number | null => {
  const end = 'dueAt' in state ? state.dueAt : 'resumesAt' in state ? state.resumesAt : null;

  return end === null || end <= now ? null : (end - now) % SECOND_MS || SECOND_MS;
};

const isStill = ({
  phase,
}: RunStateType): boolean => phase !== RunPhase.COUNTING && phase !== RunPhase.LOADING;

const buildButton = (onPress: () => void): {
  button: HTMLButtonElement;
  set: (icon: Icon, label: string) => void;
} => {
  const button = createElement('button');
  const tip = createElement('span');
  let shownIcon: Icon | null = null;

  button.type = 'button';
  tip.className = 'tip';
  tip.ariaHidden = 'true';
  button.append(tip);
  button.addEventListener('click', ({
    isTrusted,
  }) => {
    if (isTrusted && isLayerUntouched()) {
      onPress();
    }
  });

  return {
    button,
    set: (icon, label) => {
      if (icon !== shownIcon) {
        button.querySelector('svg')?.remove();
        button.prepend(drawIcon(icon));
        shownIcon = icon;
      }

      button.ariaLabel = label;
      tip.textContent = label;
    },
  };
};

const place = (pill: HTMLElement, {
  isAtBottom,
  isAtRight,
  x,
  y,
}: PillPositionType): void => {
  const farthestX = Math.max(MARGIN, innerWidth - pill.offsetWidth - MARGIN);
  const farthestY = Math.max(MARGIN, innerHeight - pill.offsetHeight - MARGIN);

  Object.assign(pill.style, {
    bottom: isAtBottom ? `${String(Math.min(y, farthestY))}px` : 'auto',
    left: isAtRight ? 'auto' : `${String(Math.min(x, farthestX))}px`,
    right: isAtRight ? `${String(Math.min(x, farthestX))}px` : 'auto',
    top: isAtBottom ? 'auto' : `${String(Math.min(y, farthestY))}px`,
  });
  pill.classList.toggle('at-top', pill.offsetTop < TIP_ROOM);
};

const readPosition = (pill: HTMLElement): PillPositionType => {
  const {
    bottom,
    left,
    right,
    top,
  } = pill.getBoundingClientRect();
  const fromRight = innerWidth - right;
  const fromBottom = innerHeight - bottom;
  const isAtRight = fromRight < left;
  const isAtBottom = fromBottom < top;

  return {
    isAtBottom,
    isAtRight,
    x: Math.max(MARGIN, Math.round(isAtRight ? fromRight : left)),
    y: Math.max(MARGIN, Math.round(isAtBottom ? fromBottom : top)),
  };
};

const letDrag = (pill: HTMLElement, onMove: (position: PillPositionType) => void): void => {
  pill.addEventListener('pointerdown', (start) => {
    if (!start.isTrusted || start.button !== 0 || (start.target instanceof Element && start.target.closest('button'))) {
      return;
    }

    const {
      left,
      top,
    } = pill.getBoundingClientRect();
    const dragging = new AbortController();

    pill.setPointerCapture(start.pointerId);
    pill.classList.add('dragged');

    pill.addEventListener('pointermove', ({
      clientX,
      clientY,
    }) => {
      place(pill, {
        isAtBottom: false,
        isAtRight: false,
        x: Math.max(MARGIN, left + clientX - start.clientX),
        y: Math.max(MARGIN, top + clientY - start.clientY),
      });
    }, {
      signal: dragging.signal,
    });

    const end = (): void => {
      dragging.abort();
      pill.classList.remove('dragged');
      onMove(readPosition(pill));
    };

    for (const type of [
      'pointercancel',
      'pointerup',
    ] as const) {
      pill.addEventListener(type, end, {
        signal: dragging.signal,
      });
    }
  });
};

const buildPill = (send: SendType): ShownType => {
  const pill = createElement('div');
  const ring = drawIcon(Icon.RING);
  const left = createElement('span');
  let isPausing = true;
  // ! Where the user has just put it, before the background gives it back.
  let position: PillPositionType | null = null;

  const toggle = buildButton(() => {
    send({
      event: isPausing ? PageEvent.PAUSE : PageEvent.RESUME,
    });
  });
  const stop = buildButton(() => {
    send({
      event: PageEvent.STOP,
    });
  });

  pill.className = 'pill';
  pill.role = 'group';
  left.className = 'left';
  // ! Read when the reader goes there, never announced at each second.
  left.role = 'timer';
  pill.append(ring, left, toggle.button, stop.button);

  letDrag(pill, (moved) => {
    position = moved;
    place(pill, moved);
    send({
      event: PageEvent.MOVED,
      position: moved,
    });
  });

  return {
    element: pill,
    shape: CountdownShape.PILL,
    update: ({
      position: kept,
      state,
      texts,
    }, isPlacing) => {
      const now = Date.now();

      isPausing = !isStill(state) || state.phase === RunPhase.OUTSIDE_HOURS;
      pill.ariaLabel = texts['page.label'];
      left.textContent = describeState(state, texts, now);
      ring.style.setProperty('--share', String(readShare(state, now)));
      toggle.set(isPausing ? Icon.PAUSE : Icon.PLAY, texts[isPausing ? 'page.pause' : 'page.resume']);
      stop.set(Icon.STOP, texts['page.stop']);

      if (isPlacing && !pill.classList.contains('dragged')) {
        place(pill, position ?? kept ?? DEFAULT_POSITION);
      }

      return findNextSecond(state, now);
    },
  };
};

const buildBar = (): ShownType => {
  const bar = createElement('div');
  const done = createElement('i');
  let motion: Animation | null = null;

  bar.className = 'bar';
  bar.role = 'progressbar';
  bar.ariaValueMin = '0';
  bar.ariaValueMax = '100';
  bar.append(done);

  return {
    element: bar,
    shape: CountdownShape.BAR,
    update: ({
      state,
      texts,
    }) => {
      const now = Date.now();
      const share = readShare(state, now);

      bar.ariaLabel = texts['page.label'];
      bar.ariaValueNow = String(Math.round(share * 100));
      bar.ariaValueText = describeState(state, texts, now);
      bar.classList.toggle('still', isStill(state));
      done.style.transform = `scaleX(${String(share)})`;
      motion?.cancel();
      motion = state.phase === RunPhase.COUNTING
        ? done.animate([
            {
              transform: `scaleX(${String(share)})`,
            },
            {
              transform: 'scaleX(0)',
            },
          ], {
            duration: Math.max(0, state.dueAt - now),
            fill: 'forwards',
          })
        : null;

      return null;
    },
  };
};

export type CountdownType = {
  remove: () => void;
  show: (view: PageViewType) => void;
};

export const createCountdown = (send: SendType): CountdownType => {
  let shown: ShownType | null = null;
  let view: PageViewType | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const remove = (): void => {
    clearTimeout(timer);

    if (shown) {
      leaveLayer(shown.element);
      shown = null;
    }
  };

  const draw = (isPlacing: boolean): void => {
    clearTimeout(timer);

    // ! Nobody sees a hidden tab: it is drawn once, as it comes back.
    if (!shown || !view || document.hidden) {
      return;
    }

    const wait = shown.update(view, isPlacing);

    if (wait !== null) {
      timer = setTimeout(draw, wait, false);
    }
  };

  for (const [
    target,
    type,
  ] of [
      [
        document,
        'visibilitychange',
      ],
      [
        window,
        'resize',
      ],
    ] as const) {
    target.addEventListener(type, () => {
      draw(true);
    });
  }

  return {
    remove,
    show: (next) => {
      view = next;

      if (shown?.shape !== next.shape) {
        remove();
        shown = next.shape === null ? null : next.shape === CountdownShape.PILL ? buildPill(send) : buildBar();
      }

      if (shown) {
        const layer = openLayer();

        layer.setDark(next.isDark);

        if (!shown.element.isConnected) {
          layer.add(shown.element);
        }

        draw(true);
      }
    },
  };
};
