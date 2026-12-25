const CHALLENGES = [
  '#captcha-form',
  '#challenge-form',
  '#challenge-stage',
  '#px-captcha',
  '.arkose-challenge',
  '.cf-turnstile',
  '.g-recaptcha:not([data-size="invisible"])',
  '.h-captcha:not([data-size="invisible"])',
  'form[action*="validateCaptcha"]',
  'iframe[src*="arkoselabs.com"]',
  'iframe[src*="captcha-delivery.com"]',
  'iframe[src*="challenges.cloudflare.com"]',
  'iframe[src*="funcaptcha.com"]',
  'iframe[src*="hcaptcha.com"]:not([src*="invisible"])',
  'iframe[src*="recaptcha/"][src*="/anchor"]:not([src*="size=invisible"])',
  'iframe[src*="recaptcha/"][src*="/bframe"]',
].join(',');

// ! Cloudflare's waiting page hides its question from scripts: only this file gives it away.
const WAITING_PAGE = 'script[src*="/chl_page/"]';
const SMALLEST_SIZE = 30;

const isShown = (element: Element): boolean => {
  const {
    height,
    width,
  } = element.getBoundingClientRect();

  return height >= SMALLEST_SIZE && width >= SMALLEST_SIZE && element.checkVisibility({
    opacityProperty: true,
    visibilityProperty: true,
  });
};

export const hasCaptcha = (): boolean => document.querySelector(WAITING_PAGE) !== null ||
  [
    ...document.querySelectorAll(CHALLENGES),
  ].some((element) => isShown(element));
