import type { PokerCard, Suit } from '../types/poker';
import { getRankDisplay, getSuitColor } from '../lib/deck';

interface SuitPipProps {
  suit: Suit;
  className?: string;
}

export function SuitIcon({ suit, className = 'w-5 h-5' }: SuitPipProps) {
  if (suit === 'heart') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M16 28 C16 28 4 19.5 4 11.5 C4 7.2 7.4 4 11.2 4 C13.5 4 15.1 5.2 16 6.8 C16.9 5.2 18.5 4 20.8 4 C24.6 4 28 7.2 28 11.5 C28 19.5 16 28 16 28 Z"
          fill="#ef4444"
          stroke="#b91c1c"
          strokeWidth="1.4"
        />
        <ellipse cx="10.5" cy="9.5" rx="2.2" ry="1.3" fill="#fecaca" opacity="0.8" />
      </svg>
    );
  }
  if (suit === 'diamond') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M16 3 L27 16 L16 29 L5 16 Z"
          fill="#f97316"
          stroke="#c2410c"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M16 7 L21 16 L16 25 L11 16 Z" fill="#fdba74" opacity="0.55" />
      </svg>
    );
  }
  if (suit === 'spade') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M16 3 C16 3 5 12.5 5 19 C5 22.8 7.8 25.2 11 25.2 C13 25.2 14.5 24.3 15.2 23.2 L13.5 29 H18.5 L16.8 23.2 C17.5 24.3 19 25.2 21 25.2 C24.2 25.2 27 22.8 27 19 C27 12.5 16 3 16 3 Z"
          fill="#1e293b"
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="12.5" cy="16" r="1.8" fill="#64748b" opacity="0.55" />
      </svg>
    );
  }
  if (suit === 'club') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <circle cx="16" cy="9.5" r="5.5" fill="#0f766e" stroke="#115e59" strokeWidth="1.3" />
        <circle cx="9.8" cy="18.2" r="5.4" fill="#0f766e" stroke="#115e59" strokeWidth="1.3" />
        <circle cx="22.2" cy="18.2" r="5.4" fill="#0f766e" stroke="#115e59" strokeWidth="1.3" />
        <path d="M14.2 20 L12.5 29 H19.5 L17.8 20 Z" fill="#0f766e" stroke="#115e59" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M16 2 L19.8 10.5 L29 11.4 L22 17.7 L24 27 L16 22.2 L8 27 L10 17.7 L3 11.4 L12.2 10.5 Z"
        fill="#facc15"
        stroke="#ea580c"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FaceCharacterIllustration({ rank }: { rank: PokerCard['rank'] }) {
  if (rank === 14) {
    // Rainbow Joker Dino
    return (
      <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
        <circle cx="40" cy="42" r="30" fill="#fef08a" stroke="#f59e0b" strokeWidth="3" />
        {/* Jester Hat */}
        <path
          d="M16 28 Q22 8 34 22 L40 8 L46 22 Q58 8 64 28 Z"
          fill="#ec4899"
          stroke="#be185d"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="17" cy="17" r="4" fill="#38bdf8" />
        <circle cx="40" cy="8" r="4.5" fill="#facc15" />
        <circle cx="63" cy="17" r="4" fill="#4ade80" />
        {/* Cute Eyes & Smile */}
        <circle cx="31" cy="41" r="4" fill="#1e293b" />
        <circle cx="49" cy="41" r="4" fill="#1e293b" />
        <circle cx="32.2" cy="39.8" r="1.4" fill="#ffffff" />
        <circle cx="50.2" cy="39.8" r="1.4" fill="#ffffff" />
        <circle cx="24" cy="48" r="4" fill="#fda4af" opacity="0.7" />
        <circle cx="56" cy="48" r="4" fill="#fda4af" opacity="0.7" />
        <path
          d="M31 51 Q40 60 49 51"
          fill="none"
          stroke="#b45309"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (rank === 13) {
    // King: Cute Dino King with Crown
    return (
      <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
        <path
          d="M22 26 L28 12 L40 21 L52 12 L58 26 Z"
          fill="#facc15"
          stroke="#ca8a04"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="40" cy="46" r="24" fill="#4ade80" stroke="#16a34a" strokeWidth="3" />
        <circle cx="32" cy="43" r="3.5" fill="#0f172a" />
        <circle cx="48" cy="43" r="3.5" fill="#0f172a" />
        <circle cx="33" cy="41.8" r="1.2" fill="#fff" />
        <circle cx="49" cy="41.8" r="1.2" fill="#fff" />
        <path
          d="M32 54 Q40 61 48 54"
          fill="none"
          stroke="#14532d"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (rank === 12) {
    // Queen: Cute Star Princess
    return (
      <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
        <path
          d="M24 25 L32 13 L40 22 L48 13 L56 25 Z"
          fill="#f472b6"
          stroke="#db2777"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="40" cy="46" r="23" fill="#ffedd5" stroke="#fb923c" strokeWidth="3" />
        <circle cx="32" cy="44" r="3.4" fill="#0f172a" />
        <circle cx="48" cy="44" r="3.4" fill="#0f172a" />
        <circle cx="25" cy="50" r="3.5" fill="#fda4af" />
        <circle cx="55" cy="50" r="3.5" fill="#fda4af" />
        <path
          d="M33 53 Q40 59 47 53"
          fill="none"
          stroke="#be123c"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  // Jack: Cute Little Builder / Knight
  return (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path
        d="M19 36 C19 19 61 19 61 36 Z"
        fill="#38bdf8"
        stroke="#0284c7"
        strokeWidth="3"
      />
      <rect x="16" y="34" width="48" height="7" rx="3.5" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
      <circle cx="40" cy="50" r="20" fill="#fde68a" stroke="#d97706" strokeWidth="3" />
      <circle cx="33" cy="48" r="3.2" fill="#0f172a" />
      <circle cx="47" cy="48" r="3.2" fill="#0f172a" />
      <path
        d="M33 57 Q40 62 47 57"
        fill="none"
        stroke="#92400e"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export type CardSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<CardSize, string> = {
  xs: 'w-14 h-20 rounded-xl',
  sm: 'w-16 h-24 sm:w-20 sm:h-28 rounded-2xl',
  md: 'w-20 h-28 sm:w-24 sm:h-36 rounded-2xl',
  lg: 'w-24 h-36 sm:w-28 sm:h-40 rounded-3xl',
};

const RANK_TEXT_CLASSES: Record<CardSize, string> = {
  xs: 'text-base',
  sm: 'text-xl sm:text-2xl',
  md: 'text-2xl sm:text-3xl',
  lg: 'text-3xl sm:text-4xl',
};

export interface PlayingCardProps {
  card: PokerCard;
  size?: CardSize;
  faceDown?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  dimmed?: boolean;
  disabled?: boolean;
  aceAsNumber?: boolean;
  showCountDots?: boolean;
  badgeText?: string;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

export function PlayingCard({
  card,
  size = 'md',
  faceDown = false,
  selected = false,
  highlighted = false,
  dimmed = false,
  disabled = false,
  aceAsNumber = true,
  showCountDots = false,
  badgeText,
  onClick,
  className = '',
  ariaLabel,
}: PlayingCardProps) {
  const color = getSuitColor(card.suit);
  const rankLabel = getRankDisplay(card.rank, aceAsNumber);
  const isRed = color === 'red';
  const isRainbow = color === 'rainbow';

  const colorText = isRainbow
    ? 'text-amber-600'
    : isRed
      ? 'text-rose-600'
      : 'text-slate-800';

  const borderStyle = selected
    ? 'border-4 border-sky-500 ring-4 ring-sky-200 -translate-y-1.5 shadow-lg'
    : highlighted
      ? 'border-4 border-amber-400 ring-4 ring-amber-200 animate-match-glow shadow-lg'
      : 'border-2 border-b-4 border-slate-200 border-b-slate-300 shadow-md';

  const interactiveClass = onClick && !disabled
    ? 'cursor-pointer hover:-translate-y-1 active:translate-y-0.5 transition-all duration-150'
    : '';

  const content = faceDown ? (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit] bg-gradient-to-br from-sky-400 via-indigo-400 to-violet-500 p-1.5">
      <div className="flex h-full w-full items-center justify-center rounded-[12px] border-2 border-dashed border-white/75 bg-white/15">
        <svg viewBox="0 0 48 48" className="h-3/5 w-3/5 text-amber-200" aria-hidden="true">
          <path
            d="M24 4 L29 17 L43 18 L32 27 L35 41 L24 34 L13 41 L16 27 L5 18 L19 17 Z"
            fill="currentColor"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  ) : (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[inherit] p-1.5 sm:p-2 ${
        isRainbow
          ? 'bg-gradient-to-br from-amber-50 via-pink-50 to-sky-50'
          : 'bg-white'
      }`}
    >
      {/* Top-left rank & suit */}
      <div className={`flex shrink-0 items-center justify-between leading-none ${colorText}`}>
        <div className="flex flex-col items-center">
          <span className={`font-black tracking-tight ${RANK_TEXT_CLASSES[size]}`}>
            {rankLabel}
          </span>
        </div>
        <SuitIcon
          suit={card.suit}
          className={size === 'xs' ? 'h-3.5 w-3.5' : size === 'sm' ? 'h-4 w-4 sm:h-5 sm:w-5' : 'h-5 w-5 sm:h-6 sm:w-6'}
        />
      </div>

      {/* Center visual */}
      <div className="flex min-h-0 flex-1 items-center justify-center px-0.5">
        {card.rank >= 11 ? (
          <div className={size === 'xs' ? 'h-8 w-8' : size === 'sm' ? 'h-10 w-10 sm:h-12 sm:w-12' : 'h-12 w-12 sm:h-16 sm:w-16'}>
            <FaceCharacterIllustration rank={card.rank} />
          </div>
        ) : showCountDots && card.rank <= 6 && size !== 'xs' ? (
          <div className="grid grid-cols-2 gap-1 place-items-center">
            {Array.from({ length: card.rank }).map((_, idx) => (
              <SuitIcon
                key={idx}
                suit={card.suit}
                className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4 sm:h-5 sm:w-5'}
              />
            ))}
          </div>
        ) : (
          <div className="relative flex items-center justify-center">
            <SuitIcon
              suit={card.suit}
              className={
                size === 'xs'
                  ? 'h-8 w-8 opacity-20'
                  : size === 'sm'
                    ? 'h-10 w-10 sm:h-12 sm:w-12 opacity-20'
                    : 'h-14 w-14 sm:h-16 sm:w-16 opacity-20'
              }
            />
            <span
              className={`absolute font-black leading-none ${colorText} ${
                size === 'xs'
                  ? 'text-2xl'
                  : size === 'sm'
                    ? 'text-3xl sm:text-4xl'
                    : size === 'md'
                      ? 'text-4xl sm:text-5xl'
                      : 'text-5xl sm:text-6xl'
              }`}
            >
              {rankLabel}
            </span>
          </div>
        )}
      </div>

      {/* Bottom-right mini mirror */}
      <div className={`flex shrink-0 items-center justify-end leading-none ${size === 'xs' ? 'max-sm:hidden' : ''} ${colorText}`}>
        <span className="text-[11px] font-extrabold opacity-75 sm:text-xs">{rankLabel}</span>
      </div>

      {badgeText ? (
        <span className="absolute bottom-1 left-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-amber-950 shadow-sm">
          {badgeText}
        </span>
      ) : null}
    </div>
  );

  const label =
    ariaLabel ?? (faceDown ? '背面扑克牌' : `${rankLabel} ${card.suit}`);

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={`relative shrink-0 select-none focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-400 ${SIZE_CLASSES[size]} ${borderStyle} ${interactiveClass} ${
          dimmed ? 'opacity-45' : ''
        } ${disabled ? 'cursor-default opacity-75' : ''} ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      aria-label={label}
      className={`relative shrink-0 select-none ${SIZE_CLASSES[size]} ${borderStyle} ${
        dimmed ? 'opacity-45' : ''
      } ${className}`}
    >
      {content}
    </div>
  );
}
