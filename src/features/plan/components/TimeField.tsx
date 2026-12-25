import EntryInput from '$components/common/EntryInput';
import useEntry from '$hooks/useEntry';

import { parseTime } from '../schedule-form.utils';

const LONGEST_ENTRY = 10;

type TimeFieldPropsType = {
  label: string;
  onChange: (time: string) => void;
  // ! `HH:MM`.
  time: string;
};

const TimeField = ({
  label,
  onChange,
  time,
}: TimeFieldPropsType) => {
  const {
    end,
    type,
    typed,
  } = useEntry<string>((entry) => {
    const read = parseTime(entry);

    if (read !== null) {
      onChange(read);
    }
  });

  return (
    <EntryInput
      aria-label={label}
      className="w-20 shrink-0"
      maxLength={LONGEST_ENTRY}
      onEnd={end}
      onType={type}
      value={typed ?? time}
    />
  );
};

export default TimeField;
