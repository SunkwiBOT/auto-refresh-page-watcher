import { useRef } from 'react';

import EntryInput from '$components/common/EntryInput';
import { keepDigits } from '$components/common/NumberField';
import useEntry from '$hooks/useEntry';
import { useTranslator } from '$i18n/translator';
import {
  type DurationPartsType,
  joinDuration,
  padTime,
  splitDuration,
} from '$lib/time.utils';

import { MAXIMUM_SECONDS } from '../duration.constants';

const PARTS = [
  'hours',
  'minutes',
  'seconds',
] as const satisfies (keyof DurationPartsType)[];

const PART_LENGTH = 2;

type TypedType = Record<keyof DurationPartsType, string>;

const toTyped = (total: number): TypedType => {
  const {
    hours,
    minutes,
    seconds,
  } = splitDuration(total);

  return {
    hours: padTime(hours),
    minutes: padTime(minutes),
    seconds: padTime(seconds),
  };
};

const readTyped = ({
  hours,
  minutes,
  seconds,
}: TypedType): number => Math.min(MAXIMUM_SECONDS, joinDuration({
  hours: Number(hours),
  minutes: Number(minutes),
  seconds: Number(seconds),
}));

type DurationEntryPropsType = {
  onChange: (seconds: number) => void;
  seconds: number;
};

const DurationEntry = ({
  onChange,
  seconds,
}: DurationEntryPropsType) => {
  const {
    text,
  } = useTranslator();
  // ! The three together: 90 seconds stay so while they are typed, then become 1 minute 30.
  const {
    end,
    type,
    typed,
  } = useEntry<TypedType>((entry) => {
    const total = readTyped(entry);

    if (total > 0) {
      onChange(total);
    }
  });
  const shown = typed ?? toTyped(seconds);
  const fields = useRef<HTMLDivElement>(null);

  return (
    <div className="flex items-start justify-center gap-2" ref={fields}>
      {PARTS.map((part) => (
        <div className="contents" key={part}>
          {part !== 'hours' && (
            <span aria-hidden={true} className="text-[26px]/14 font-[650] text-muted-foreground">:</span>
          )}
          <label className="grid justify-items-center gap-1 text-xs text-muted-foreground">
            <EntryInput
              className="h-14 w-19 p-0 text-[28px] font-[650]"
              id={`duration-${part}`}
              inputMode="numeric"
              onEnd={(next) => {
                if (!fields.current?.contains(next)) {
                  end();
                }
              }}
              onType={(entry) => {
                const next = {
                  ...shown,
                  [part]: keepDigits(entry, PART_LENGTH),
                };
                const total = readTyped(next);

                type(next);

                if (total > 0) {
                  onChange(total);
                }
              }}
              value={shown[part]}
            />
            {text(`duration.${part}`)}
          </label>
        </div>
      ))}
    </div>
  );
};

export default DurationEntry;
