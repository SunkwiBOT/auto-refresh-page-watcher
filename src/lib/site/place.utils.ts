// ! A page whatever its query: some sites write their whole state after the `?`.
export const readPlace = (address: string | null): string | null => {
  const url = URL.parse(address ?? '');

  return url && `${url.host}${url.pathname}`;
};
