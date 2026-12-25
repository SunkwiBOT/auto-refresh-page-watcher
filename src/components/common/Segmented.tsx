type SegmentedPropsType<Value> = {
  label: string;
  onChange: (value: Value) => void;
  options: readonly {
    label: string;
    value: Value;
  }[];
  value: Value;
};

const Segmented = <Value extends string>({
  label,
  onChange,
  options,
  value,
}: SegmentedPropsType<Value>) => (
  <div aria-label={label} className="flex rounded-sm border border-border-strong" role="group">
    {options.map((option) => (
      <button
        aria-pressed={option.value === value}
        className="min-h-7.5 flex-1 border-l border-border-strong px-2 py-1 text-[13px]/4.5 font-semibold break-keep text-muted-foreground transition-colors duration-120 first:rounded-l-[3px] first:border-l-0 last:rounded-r-[3px] hover:bg-hover focus-visible:-outline-offset-2 aria-pressed:bg-selected aria-pressed:text-foreground"
        key={option.value}
        onClick={() => {
          onChange(option.value);
        }}
        type="button"
      >
        {option.label}
      </button>
    ))}
  </div>
);

export default Segmented;
