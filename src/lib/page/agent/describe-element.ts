import type { ChosenElementType } from '$lib/page/page.types';
import { normalizeText } from '$lib/watch/text.utils';

const LABEL_LENGTH = 60;
const KEPT_CLASSES = 3;

// ! Made by a tool at each build or each visit: they would lead nowhere after a refresh.
const GENERATED_NAME = /\d{3}|^(?:css|jsx|sc|svelte)-|[\da-f]{8}|[:«»]|[_-](?=[A-Za-z]*\d)[\dA-Za-z]{5,}$/u;
const NAMING_ATTRIBUTES = [
  'data-testid',
  'data-test-id',
  'data-test',
  'data-qa',
  'data-cy',
  'itemprop',
  'name',
];

// ! Tags a page normally has once.
const LANDMARKS: ReadonlySet<string> = new Set([
  'body',
  'footer',
  'h1',
  'header',
  'html',
  'main',
  'nav',
]);

const isLasting = (name: string): boolean => name !== '' && !GENERATED_NAME.test(name);

const listDescriptions = (element: Element): string[] => {
  const tag = CSS.escape(element.localName);
  const classes = [
    ...element.classList,
  ].filter((name) => isLasting(name)).map((name) => `.${CSS.escape(name)}`);

  return [
    ...isLasting(element.id)
      ? [
          `#${CSS.escape(element.id)}`,
        ]
      : [],
    ...NAMING_ATTRIBUTES.flatMap((attribute) => {
      const value = element.getAttribute(attribute) ?? '';

      return isLasting(value)
        ? [
            `${tag}[${attribute}="${CSS.escape(value)}"]`,
          ]
        : [];
    }),
    ...classes.map((name) => `${tag}${name}`),
    ...classes.length > 1
      ? [
          `${tag}${classes.slice(0, KEPT_CLASSES).join('')}`,
        ]
      : [],
    ...LANDMARKS.has(element.localName)
      ? [
          tag,
        ]
      : [],
  ];
};

const leadsOnlyTo = (selector: string, element: Element): boolean => {
  const found = document.querySelectorAll(selector);

  return found.length === 1 && found[0] === element;
};

const toStep = (element: Element): string => {
  const tag = CSS.escape(element.localName);
  const namesakes = [
    ...element.parentElement?.children ?? [],
  ].filter(({
    localName,
  }) => localName === element.localName);

  return namesakes.length > 1 ? `${tag}:nth-of-type(${String(namesakes.indexOf(element) + 1)})` : tag;
};

const findSelector = (element: Element): string => {
  const own = listDescriptions(element).find((selector) => leadsOnlyTo(selector, element));

  if (own !== undefined) {
    return own;
  }

  let path = toStep(element);
  let ancestor = element.parentElement;

  while (ancestor) {
    const end = path;
    const anchored = listDescriptions(ancestor)
      .map((selector) => `${selector} > ${end}`)
      .find((selector) => leadsOnlyTo(selector, element));

    if (anchored !== undefined) {
      return anchored;
    }

    path = `${toStep(ancestor)} > ${path}`;
    ancestor = ancestor.parentElement;
  }

  return path;
};

const readName = (element: Element): string => [
  element instanceof HTMLElement ? element.innerText : element.textContent,
  element.getAttribute('aria-label'),
  element.getAttribute('alt'),
  element instanceof HTMLInputElement && element.matches('[type="button"], [type="submit"], [type="reset"]') ? element.value : null,
  element.getAttribute('title'),
  element.getAttribute('placeholder'),
  element.querySelector('img[alt]')?.getAttribute('alt'),
].map((name) => normalizeText(name ?? '')).find((name) => name !== '') ?? '';

export const readLabel = (element: Element): string => {
  const name = readName(element);

  return name.length > LABEL_LENGTH ? `${name.slice(0, LABEL_LENGTH - 1).trimEnd().toWellFormed()}…` : name;
};

export const describeElement = (element: Element, kind: string): ChosenElementType => ({
  label: readLabel(element) || kind,
  selector: findSelector(element),
});
