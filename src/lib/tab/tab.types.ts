export type TabType = {
  // ! Without its `#`. `null` when the browser hides it, or for a page of its own (`isRestricted`, `fileName`).
  address: string | null;
  // ! Of a file of the computer: no access opens it. `null` for any other page.
  fileName: string | null;
  isPrivate: boolean;
  isRestricted: boolean;
  tabId: number;
  windowId: number;
};
