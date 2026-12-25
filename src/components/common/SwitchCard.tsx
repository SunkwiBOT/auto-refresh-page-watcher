import { type ReactNode, useId } from 'react';

type SwitchCardPropsType = {
  isDisabled?: boolean;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  text?: ReactNode;
  title: string;
};

const SwitchCard = ({
  isDisabled,
  isOn,
  onChange,
  text,
  title,
}: SwitchCardPropsType) => {
  const id = useId();

  return (
    <label className="flex items-center gap-4 rounded-sm border border-border-strong p-3 hover:bg-hover has-disabled:cursor-not-allowed has-disabled:hover:bg-transparent">
      <span className="grid min-w-0 flex-1 gap-0.5 wrap-anywhere">
        <span className="font-semibold" id={id}>{title}</span>
        {text !== undefined && <span className="text-[13px]/4.5 text-muted-foreground" id={`${id}-text`}>{text}</span>}
      </span>
      <span className="relative inline-grid shrink-0">
        <input
          aria-describedby={text === undefined ? undefined : `${id}-text`}
          aria-labelledby={id}
          autoComplete="off"
          checked={isOn}
          className="peer h-5 w-9 appearance-none rounded-full bg-input transition-colors duration-150 checked:bg-primary disabled:opacity-50 forced-colors:appearance-auto"
          disabled={isDisabled}
          onChange={(event) => {
            onChange(event.target.checked);
          }}
          role="switch"
          type="checkbox"
        />
        <span
          aria-hidden={true}
          className="pointer-events-none absolute top-0.5 left-0.5 size-4 rounded-full bg-switch-thumb transition-[translate] duration-150 peer-checked:translate-x-4 forced-colors:hidden"
        />
      </span>
    </label>
  );
};

export default SwitchCard;
