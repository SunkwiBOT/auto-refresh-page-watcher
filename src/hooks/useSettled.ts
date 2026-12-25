import { useEffect, useState } from 'react';

const SETTLING_MS = 400;

// ! Nothing may move between a press and its release: the button would slide away from the pointer.
const useSettled = <Value>(value: Value): Value => {
  const [
    settled,
    setSettled,
  ] = useState(value);
  const [
    isPressed,
    setIsPressed,
  ] = useState(false);

  useEffect(() => {
    const press = (): void => {
      setIsPressed(true);
    };

    const release = (): void => {
      setIsPressed(false);
    };

    document.addEventListener('pointerdown', press, true);
    document.addEventListener('pointerup', release, true);
    document.addEventListener('pointercancel', release, true);

    return () => {
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('pointerup', release, true);
      document.removeEventListener('pointercancel', release, true);
    };
  }, []);

  useEffect(() => {
    if (isPressed || value === settled) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setSettled(value);
    }, SETTLING_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [
    isPressed,
    settled,
    value,
  ]);

  return settled;
};

export default useSettled;
