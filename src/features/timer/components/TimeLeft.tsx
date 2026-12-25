import type { ReactNode } from 'react';

import useSecondsUntil from '$hooks/useSecondsUntil';

type TimeLeftPropsType = {
  children: (seconds: number) => ReactNode;
  until: number;
};

// ! On its own, so that a second that passes draws nothing else.
const TimeLeft = ({
  children,
  until,
}: TimeLeftPropsType) => children(useSecondsUntil(until));

export default TimeLeft;
