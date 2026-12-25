import type { PopupView } from './popup-view.constants';

export const toOpenerId = (view: PopupView): string => `open-${view}`;
