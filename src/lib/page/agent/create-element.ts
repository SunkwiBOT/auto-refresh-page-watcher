const XHTML = 'http://www.w3.org/1999/xhtml';

// ! In an XML document, `document.createElement` makes something that is no HTML element.
export const createElement = <Name extends keyof HTMLElementTagNameMap>(name: Name): HTMLElementTagNameMap[Name] =>
  document.createElementNS(XHTML, name) as HTMLElementTagNameMap[Name];
