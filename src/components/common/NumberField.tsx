import useEntry from '$hooks/useEntry';

import EntryInput from './EntryInput';

type NumberFieldPropsType = {
  label: string;
  maximum: number;
  minimum: number;
  onChange: (value: number) => void;
  value: number;
};

// ! Cut here rather than by the field, which would count the spaces of a pasted number.
export const keepDigits = (typed: string, longest: number): string => typed.replaceAll(/\D/gu, '').slice(0, longest);

const NumberField = ({
  label,
  maximum,
  minimum,
  onChange,
  value,
}: NumberFieldPropsType) => {
  const {
    end,
    type,
    typed,
  } = useEntry<string>((entry) => {
    if (entry !== '') {
      onChange(Math.min(maximum, Math.max(minimum, Number(entry))));
    }
  });

  return (
    <EntryInput
      aria-label={label}
      className="w-16 shrink-0 px-1"
      inputMode="numeric"
      onEnd={end}
      onType={(next) => {
        type(keepDigits(next, String(maximum).length));
      }}
      value={typed ?? String(value)}
    />
  );
};

export default NumberField;
