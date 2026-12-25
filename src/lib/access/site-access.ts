import { readSite, toHostPatterns } from '$lib/site/site.utils';

import { hasAccess } from './access';

export const isAddressAllowed = async (address: string | null | undefined): Promise<boolean> => {
  const site = readSite(address);

  return site !== null && hasAccess(toHostPatterns(site));
};
