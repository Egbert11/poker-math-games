import { useEffect, useEffectEvent, useState } from 'react';

export function useGameTimer(delay: number | null, advance: () => void, step?: unknown) {
  const onElapsed = useEffectEvent(advance);

  useEffect(() => {
    if (delay === null) return;
    const timer = window.setTimeout(() => onElapsed(), delay);
    return () => window.clearTimeout(timer);
  }, [delay, step]);
}

export function useShowcase(step: unknown, duration: number) {
  const [shown, setShown] = useState<unknown>(null);
  const showing = step !== null && shown !== step;
  useGameTimer(showing ? duration : null, () => setShown(step), step);
  return showing;
}
