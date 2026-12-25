import { storage } from 'wxt/utils/storage';

import type { PopupView } from './popup-view.constants';

export type ReturnViewType = {
  tabId: number;
  view: PopupView;
};

// ! Choosing an element of the page closes the popup: the next one opens where it was.
export const returnViewItem = storage.defineItem<ReturnViewType | null>('session:return-view', {
  fallback: null,
});

// ! The sites the user only wants refreshed, in memory: asked again once the browser restarts.
export const plainSitesItem = storage.defineItem<string[]>('session:plain-sites', {
  fallback: [],
});
