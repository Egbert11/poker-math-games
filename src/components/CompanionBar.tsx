import type { CompanionId, CompanionMood } from '../types/poker';
import { COMPANIONS } from '../data/gamesCatalog';

interface CompanionAvatarProps {
  companion: CompanionId;
  mood: CompanionMood;
  className?: string;
}

export function CompanionAvatar({ companion, mood, className = 'h-12 w-12' }: CompanionAvatarProps) {
  const isDino = companion === 'dino';
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      {isDino ? (
        <>
          {/* Dino Spikes */}
          <path
            d="M22 18 L30 8 L38 17 L46 8 L54 19"
            fill="#f97316"
            stroke="#c2410c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="44" r="27" fill="#4ade80" stroke="#15803d" strokeWidth="3.5" />
          {/* Cheeks */}
          <circle cx="24" cy="49" r="4.5" fill="#fbcfe8" opacity="0.75" />
          <circle cx="56" cy="49" r="4.5" fill="#fbcfe8" opacity="0.75" />
        </>
      ) : (
        <>
          {/* Bear Ears */}
          <circle cx="21" cy="22" r="10" fill="#d97706" stroke="#92400e" strokeWidth="3" />
          <circle cx="59" cy="22" r="10" fill="#d97706" stroke="#92400e" strokeWidth="3" />
          <circle cx="21" cy="22" r="5" fill="#fde68a" />
          <circle cx="59" cy="22" r="5" fill="#fde68a" />
          <circle cx="40" cy="45" r="27" fill="#f59e0b" stroke="#92400e" strokeWidth="3.5" />
          <ellipse cx="40" cy="52" rx="12" ry="9" fill="#fef3c7" />
        </>
      )}

      {/* Eyes */}
      {mood === 'cheering' || mood === 'proud' ? (
        <>
          <path d="M27 40 Q31 35 35 40" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          <path d="M45 40 Q49 35 53 40" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="31" cy="40" r="3.8" fill="#0f172a" />
          <circle cx="49" cy="40" r="3.8" fill="#0f172a" />
          <circle cx="32.2" cy="38.5" r="1.4" fill="#ffffff" />
          <circle cx="50.2" cy="38.5" r="1.4" fill="#ffffff" />
        </>
      )}

      {!isDino ? <ellipse cx="40" cy="48" rx="3.5" ry="2.5" fill="#78350f" /> : null}

      {/* Mouth */}
      {mood === 'surprised' ? (
        <circle cx="40" cy="56" r="4.5" fill="#991b1b" />
      ) : mood === 'thinking' ? (
        <path d="M35 56 H45" fill="none" stroke="#14532d" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path
          d="M31 54 Q40 62 49 54"
          fill="none"
          stroke={isDino ? '#14532d' : '#78350f'}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

interface CompanionBarProps {
  companion: CompanionId;
  mood: CompanionMood;
  message: string;
  babyScore: number;
  aiScore: number;
  scoreUnit?: string;
  activeTurn?: 'baby' | 'ai' | 'both' | null;
}

export function CompanionBar({
  companion,
  mood,
  message,
  babyScore,
  aiScore,
  scoreUnit = '张',
  activeTurn = null,
}: CompanionBarProps) {
  const profile = COMPANIONS[companion];

  return (
    <div className="mx-auto grid w-full max-w-4xl grid-cols-2 gap-2 sm:grid-cols-[auto_1fr_auto] sm:items-center">
      {/* Baby Score Pill */}
      <div
        className={`flex items-center justify-between gap-1 rounded-2xl border-2 px-2 py-1 sm:gap-3 sm:px-3.5 sm:py-2 shadow-sm transition-all sm:justify-start ${
          activeTurn === 'baby' || activeTurn === 'both'
            ? 'border-sky-400 bg-sky-50 ring-2 ring-sky-200'
            : 'border-white/90 bg-white/85'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-100 text-xl" aria-hidden="true">
            👦
          </span>
          <div>
            <div className="text-xs font-bold text-slate-500">宝宝</div>
            <div className="text-base font-black text-sky-700">
              {babyScore} <span className="text-xs font-bold">{scoreUnit}</span>
            </div>
          </div>
        </div>
        {activeTurn === 'baby' ? (
          <span className="rounded-full bg-sky-500 px-2.5 py-0.5 text-xs font-black text-white">
            轮到宝宝
          </span>
        ) : null}
      </div>

      {/* Speech Bubble */}
      <div className="col-span-2 row-start-2 flex items-center gap-2.5 rounded-2xl sm:col-span-1 sm:row-start-auto border-2 border-amber-200 bg-white/90 px-3 py-2 shadow-sm">
        <div className={mood === 'cheering' ? 'animate-wiggle shrink-0' : 'animate-gentle-bob shrink-0'}>
          <CompanionAvatar companion={companion} mood={mood} className="h-11 w-11 sm:h-12 sm:w-12" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-black text-amber-700">{profile.name}</span>
            {activeTurn === 'ai' ? (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-amber-950">
                思考中…
              </span>
            ) : null}
          </div>
          <p aria-live="polite" className="text-sm font-bold leading-snug text-slate-700">{message}</p>
        </div>
      </div>

      {/* Partner Score Pill */}
      <div
        className={`flex items-center justify-between gap-1 rounded-2xl border-2 px-2 py-1 sm:gap-3 sm:px-3.5 sm:py-2 shadow-sm transition-all sm:justify-end ${
          activeTurn === 'ai'
            ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-200'
            : 'border-white/90 bg-white/85'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-xl" aria-hidden="true">
            {profile.badge}
          </span>
          <div>
            <div className="text-xs font-bold text-slate-500">{profile.shortName}</div>
            <div className="text-base font-black text-amber-700">
              {aiScore} <span className="text-xs font-bold">{scoreUnit}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
