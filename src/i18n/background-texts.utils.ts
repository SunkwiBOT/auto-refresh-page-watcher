const PREFIXES = [
  'background.',
  'page.',
];

export const isBackgroundText = (key: string): boolean => PREFIXES.some((prefix) => key.startsWith(prefix));

// ! The browser's own message files take no dot in a name.
export const toMessageName = (key: string): string => key.replaceAll('.', '_');
