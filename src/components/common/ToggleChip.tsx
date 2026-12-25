import type { ComponentProps } from 'react';

type ToggleChipPropsType = Omit<ComponentProps<'button'>, 'aria-pressed' | 'className' | 'type'> & {
  isPressed: boolean;
};

const ToggleChip = ({
  isPressed,
  ...props
}: ToggleChipPropsType) => (
  <button
    aria-pressed={isPressed}
    className="min-h-7 rounded-sm border border-border-strong px-0.5 text-[13px] font-semibold text-muted-foreground transition-colors duration-120 hover:bg-hover hover:text-foreground aria-pressed:border-primary-emphasis aria-pressed:bg-selected aria-pressed:text-foreground"
    type="button"
    {...props}
  />
);

export default ToggleChip;
