import { cn } from '$lib/css.utils';
import { SECOND_MS, toClock } from '$lib/time.utils';

const LONGEST_NUMBER = 99;
const SHORT_LENGTH = 5;

const LOADING_SHARE = 0.25;

type RingPropsType = {
  // ! `null` while the page loads.
  seconds: number | null;
  totalMs: number;
};

const Ring = ({
  seconds,
  totalMs,
}: RingPropsType) => {
  const label = seconds === null || seconds <= LONGEST_NUMBER ? String(seconds ?? '') : toClock(seconds);
  const share = seconds === null ? LOADING_SHARE : Math.min(1, seconds * SECOND_MS / Math.max(totalMs, SECOND_MS));

  return (
    <div className="relative grid size-26 shrink-0 place-items-center">
      <svg
        aria-hidden={true}
        className="absolute inset-0 fill-none stroke-3"
        viewBox="0 0 36 36"
      >
        <g className={cn('origin-center', seconds === null ? 'animate-spin' : '-rotate-90')}>
          <circle className="stroke-selected" cx="18" cy="18" r="15.9" />
          <circle
            className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
            cx="18"
            cy="18"
            pathLength={100}
            r="15.9"
            strokeDasharray={100}
            strokeDashoffset={100 - share * 100}
            strokeLinecap={share > 0 ? 'round' : 'butt'}
          />
        </g>
      </svg>
      <b className={cn('tabular-nums', label.length > SHORT_LENGTH ? 'text-lg' : 'text-[26px]')} role="timer">{label}</b>
    </div>
  );
};

export default Ring;
