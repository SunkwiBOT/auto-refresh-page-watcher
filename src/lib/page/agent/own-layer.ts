import tokens from '$styles/tokens.css?inline';

import { createElement } from './create-element';
import styles from './page-agent.css?inline';

const DARK_QUERY = matchMedia('(prefers-color-scheme: dark)');

export type LayerType = {
  add: (element: Element) => void;
  setDark: (isDark: boolean | null) => void;
};

type OwnLayerType = LayerType & {
  host: HTMLElement;
  root: HTMLElement;
};

let own: OwnLayerType | null = null;

export const findOwnHost = (): Element | null => own?.host ?? null;

const HOST_STYLE = [
  [
    'all',
    'initial',
  ],
  [
    'display',
    'block',
  ],
  [
    'position',
    'fixed',
  ],
  [
    'z-index',
    '2147483647',
  ],
] as const;

const createHost = (): HTMLElement => {
  const host = createElement('div');

  for (const [
    name,
    value,
  ] of HOST_STYLE) {
    host.style.setProperty(name, value, 'important');
  }

  return host;
};

// ! What this script left before the extension was updated: nothing answers there any more.
export const removeFormerLayers = (): void => {
  const {
    cssText,
  } = createHost().style;

  for (const element of [
    ...document.documentElement.children,
  ]) {
    if (element instanceof HTMLElement && element !== own?.host && element.style.cssText === cssText) {
      element.remove();
    }
  }
};

// ! The site can move or fade what holds the countdown, to have its buttons pressed without a word.
export const isLayerUntouched = (): boolean => {
  if (own?.host.parentElement !== document.documentElement) {
    return false;
  }

  const {
    filter,
    opacity,
    transform,
  } = getComputedStyle(own.host);

  return opacity === '1' && transform === 'none' && filter === 'none' &&
    own.host.style.cssText === createHost().style.cssText;
};

const buildLayer = (): OwnLayerType => {
  const host = createHost();
  const root = createElement('div');
  let isDark: boolean | null = null;

  // ! Beside the body, so out of the text of the page. Closed: the site reads and styles nothing inside,
  // but the host itself stays in its reach.
  const shadow = host.attachShadow({
    mode: 'closed',
  });

  const sheet = createElement('style');

  sheet.textContent = `${tokens}\n${styles}`;
  shadow.append(sheet, root);
  document.documentElement.append(host);

  const applyTheme = (): void => {
    root.dataset.theme = isDark ?? DARK_QUERY.matches ? 'dark' : 'light';
  };

  applyTheme();
  DARK_QUERY.addEventListener('change', applyTheme);

  return {
    add: (element) => {
      root.append(element);
    },
    host,
    root,
    setDark: (next) => {
      isDark = next;
      applyTheme();
    },
  };
};

export const openLayer = (): LayerType => {
  own ??= buildLayer();

  // ! Some sites empty their document as they start.
  if (!own.host.isConnected) {
    document.documentElement.append(own.host);
  }

  return own;
};

export const leaveLayer = (element: Element): void => {
  element.remove();

  if (own?.root.childElementCount === 0) {
    own.host.remove();
    own = null;
  }
};
