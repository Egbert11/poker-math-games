import { CARD_RESULT_MS } from './cardTiming';
import { useState } from 'react';
import { useGameTimer } from '../lib/useSafeTimers';

interface PairPreview<State> {
  ids: string[];
  result: State;
}

export function usePairShowcase<State>(collect: (result: State) => void) {
  const [pair, setPair] = useState<PairPreview<State> | null>(null);

  useGameTimer(pair ? CARD_RESULT_MS : null, () => {
    if (!pair) return;
    collect(pair.result);
    setPair(null);
  });

  return { pair, showPair: setPair };
}
