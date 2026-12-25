type SiteInitialPropsType = {
  of: string | null;
};

const SiteInitial = ({
  of,
}: SiteInitialPropsType) => (
  <span
    aria-hidden={true}
    className="mr-1.5 grid size-7 shrink-0 place-items-center rounded-sm bg-primary text-[13px] font-bold text-primary-foreground uppercase"
  >
    {of?.replace(/^www\./u, '').charAt(0) ?? '?'}
  </span>
);

export default SiteInitial;
