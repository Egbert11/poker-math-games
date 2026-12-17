import confetti from 'canvas-confetti';
import { Home, RotateCcw, Star, Trophy } from 'lucide-react';
import { useEffect } from 'react';
import type { CompanionId } from '../types/poker';
import { COMPANIONS } from '../data/gamesCatalog';
import { CompanionAvatar } from './CompanionBar';

interface ResultModalProps {
  open: boolean;
  gameTitle: string;
  babyScore: number;
  aiScore: number;
  scoreUnit?: string;
  companion: CompanionId;
  summaryText?: string;
  onReplay: () => void;
  onBackToLobby: () => void;
}

export function ResultModal({
  open,
  gameTitle,
  babyScore,
  aiScore,
  scoreUnit = '分',
  companion,
  summaryText,
  onReplay,
  onBackToLobby,
}: ResultModalProps) {
  const isWin = babyScore > aiScore;
  const isTie = babyScore === aiScore;
  const stars = isWin ? 3 : isTie ? 2 : 1;
  const profile = COMPANIONS[companion];

  useEffect(() => {
    if (!open) return;
    try {
      void confetti({
        particleCount: isWin ? 80 : 40,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {
      // Safe in test/headless environments
    }
  }, [open, isWin]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${gameTitle} 结算`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
    >
      <div className="animate-card-pop w-full max-w-md rounded-3xl border-4 border-amber-300 bg-gradient-to-b from-amber-50 to-white p-6 text-center shadow-2xl">
        <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 shadow-inner">
          <Trophy className="h-9 w-9 text-amber-500" aria-hidden="true" />
        </div>

        <h2 className="text-2xl font-black text-slate-800">
          {isWin ? '宝宝大获全胜！' : isTie ? '并驾齐驱，平局啦！' : '完成挑战，真棒呀！'}
        </h2>

        {/* Stars */}
        <div className="my-3 flex items-center justify-center gap-2" aria-label={`获得 ${stars} 颗星星`}>
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              className={`h-10 w-10 transition-transform ${
                idx <= stars
                  ? 'scale-110 fill-amber-400 text-amber-500 drop-shadow-xs'
                  : 'fill-slate-200 text-slate-300'
              }`}
            />
          ))}
        </div>

        <div className="mb-4 flex items-center justify-center gap-4 rounded-2xl border-2 border-amber-100 bg-white p-3">
          <div>
            <div className="text-xs font-bold text-slate-500">👦 宝宝</div>
            <div className="text-2xl font-black text-sky-600">
              {babyScore} <span className="text-sm">{scoreUnit}</span>
            </div>
          </div>
          <span className="text-lg font-black text-slate-300">VS</span>
          <div>
            <div className="text-xs font-bold text-slate-500">
              {profile.badge} {profile.shortName}
            </div>
            <div className="text-2xl font-black text-amber-600">
              {aiScore} <span className="text-sm">{scoreUnit}</span>
            </div>
          </div>
        </div>

        <div className="mb-5 flex items-center gap-3 rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-left">
          <CompanionAvatar companion={companion} mood="cheering" className="h-12 w-12 shrink-0" />
          <p className="text-sm font-bold text-emerald-900">
            {summaryText ?? (isWin ? profile.winLine : profile.cheerLine)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onBackToLobby}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-slate-300 border-b-slate-400 bg-white px-4 py-2.5 text-base font-black text-slate-700 active:translate-y-0.5 active:border-b-2"
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>回大厅</span>
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-emerald-500 border-b-emerald-600 bg-emerald-500 px-4 py-2.5 text-base font-black text-white active:translate-y-0.5 active:border-b-2"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            <span>再玩一次</span>
          </button>
        </div>
      </div>
    </div>
  );
}
