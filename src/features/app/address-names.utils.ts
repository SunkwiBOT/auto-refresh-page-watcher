import { readSite } from '$lib/site/site.utils';

export const toShortAddress = (address: string): string => address.replace(/^https?:\/\//u, '');

// ! The host alone, unless another page of the same site is listed. `null` for a hidden address.
export const nameAddresses = (addresses: (string | null)[]): (address: string | null) => string | null => {
  const hosts = [
    ...new Set(addresses),
  ].map((address) => readSite(address)?.host);

  return (address) => {
    const host = readSite(address)?.host;

    if (address === null || host === undefined) {
      return address;
    }

    return hosts.filter((other) => other === host).length > 1 ? toShortAddress(address) : host;
  };
};
