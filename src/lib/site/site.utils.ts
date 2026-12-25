import { parse } from 'tldts';

export type SiteType = {
  // ! The registrable domain, or the host itself for `localhost` and an IP address.
  domain: string;
  host: string;
  origin: string;
};

const WEB_PROTOCOLS: ReadonlySet<string> = new Set([
  'http:',
  'https:',
]);

// ! `null` for `localhost`, an IP address or a public suffix.
const readRegistrableDomain = (host: string): string | null => parse(host, {
  allowPrivateDomains: true,
}).domain;

export const readSite = (address: string | null | undefined): SiteType | null => {
  const url = typeof address === 'string' ? URL.parse(address) : null;

  if (!url || !WEB_PROTOCOLS.has(url.protocol)) {
    return null;
  }

  return {
    domain: readRegistrableDomain(url.hostname) ?? url.hostname,
    host: url.hostname,
    origin: url.origin,
  };
};

export const toOriginPatterns = ({
  domain,
  host,
}: SiteType): string[] => [
  readRegistrableDomain(host) === null ? `*://${host}/*` : `*://*.${domain}/*`,
];

export const toHostPatterns = ({
  host,
}: SiteType): string[] => [
  `*://${host}/*`,
];

export const readPath = (address: string | null): string | null => URL.parse(address ?? '')?.pathname ?? null;

const withoutHash = (address: string): string => address.split('#', 1)[0] ?? address;

// ! The address a timer and its settings are known by. Of any other page, there is nothing to keep.
export const toWebAddress = (url: string): string | null => readSite(url) ? withoutHash(url) : null;
