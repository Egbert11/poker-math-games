import type { GameId } from '../types/poker';

export function GamePreviewIllust({ gameId }: { gameId: GameId }) {
  switch (gameId) {
    case 'train':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <rect x="8" y="22" width="24" height="32" rx="5" fill="#fff" stroke="#f97316" strokeWidth="2.5" />
          <text x="20" y="43" textAnchor="middle" fontSize="15" fontWeight="900" fill="#ea580c">3</text>
          <rect x="37" y="22" width="24" height="32" rx="5" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
          <text x="49" y="43" textAnchor="middle" fontSize="15" fontWeight="900" fill="#334155">5</text>
          <rect x="66" y="22" width="24" height="32" rx="5" fill="#fff" stroke="#f97316" strokeWidth="2.5" />
          <text x="78" y="43" textAnchor="middle" fontSize="15" fontWeight="900" fill="#ea580c">3</text>
          <path d="M20 14 Q49 2 78 14" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="98" cy="40" r="10" fill="#fb923c" />
        </svg>
      );
    case 'big-fish':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <ellipse cx="44" cy="36" rx="26" ry="18" fill="#38bdf8" stroke="#0284c7" strokeWidth="2.5" />
          <path d="M18 36 L6 24 L6 48 Z" fill="#0ea5e9" />
          <circle cx="56" cy="31" r="3" fill="#0f172a" />
          <text x="42" y="42" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff">9</text>
          <ellipse cx="94" cy="39" rx="14" ry="10" fill="#fde047" stroke="#ca8a04" strokeWidth="2" />
          <text x="94" y="44" textAnchor="middle" fontSize="12" fontWeight="900" fill="#854d0e">2</text>
        </svg>
      );
    case 'number-dragon':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          {[1, 2, 3, 4].map((n, i) => (
            <g key={n} transform={`translate(${10 + i * 26}, ${20 + (i % 2) * 4})`}>
              <rect width="22" height="30" rx="5" fill="#fff" stroke="#10b981" strokeWidth="2.5" />
              <text x="11" y="21" textAnchor="middle" fontSize="14" fontWeight="900" fill="#047857">{n}</text>
            </g>
          ))}
        </svg>
      );
    case 'card-sort':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <rect x="14" y="34" width="38" height="26" rx="7" fill="#ffe4e6" stroke="#f43f5e" strokeWidth="2.5" />
          <text x="33" y="52" textAnchor="middle" fontSize="15" fontWeight="900" fill="#e11d48">♥♦</text>
          <rect x="68" y="34" width="38" height="26" rx="7" fill="#e2e8f0" stroke="#334155" strokeWidth="2.5" />
          <text x="87" y="52" textAnchor="middle" fontSize="15" fontWeight="900" fill="#0f172a">♠♣</text>
          <rect x="48" y="8" width="22" height="28" rx="5" fill="#fff" stroke="#fb7185" strokeWidth="2" />
          <text x="59" y="27" textAnchor="middle" fontSize="14" fill="#e11d48">♥</text>
        </svg>
      );
    case 'missing-card':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <rect x="10" y="18" width="26" height="36" rx="6" fill="#fff" stroke="#6366f1" strokeWidth="2.5" />
          <text x="23" y="42" textAnchor="middle" fontSize="16" fontWeight="900" fill="#4338ca">4</text>
          <rect x="46" y="18" width="28" height="36" rx="6" fill="#eef2ff" stroke="#6366f1" strokeWidth="2.5" strokeDasharray="4 3" />
          <text x="60" y="43" textAnchor="middle" fontSize="20" fontWeight="900" fill="#6366f1">?</text>
          <circle cx="98" cy="24" r="12" fill="#fde047" />
          <circle cx="103" cy="21" r="10" fill="#eef2ff" />
        </svg>
      );
    case 'number-code':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <rect x="14" y="16" width="92" height="40" rx="12" fill="#f5f3ff" stroke="#8b5cf6" strokeWidth="2.5" />
          <text x="60" y="43" textAnchor="middle" fontSize="19" fontWeight="900" fill="#6d28d9">2 · 5 · 8</text>
        </svg>
      );
    case 'pattern-find':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <circle cx="22" cy="36" r="11" fill="#ec4899" />
          <rect x="40" y="25" width="22" height="22" rx="5" fill="#38bdf8" />
          <circle cx="78" cy="36" r="11" fill="#ec4899" />
          <rect x="96" y="25" width="20" height="22" rx="5" fill="#fdf4ff" stroke="#d946ef" strokeWidth="2.5" strokeDasharray="4 2" />
        </svg>
      );
    case 'make-ten':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <rect x="12" y="18" width="26" height="36" rx="6" fill="#fff" stroke="#65a30d" strokeWidth="2.5" />
          <text x="25" y="42" textAnchor="middle" fontSize="17" fontWeight="900" fill="#3f6212">4</text>
          <text x="48" y="42" textAnchor="middle" fontSize="18" fontWeight="900" fill="#65a30d">+</text>
          <rect x="58" y="18" width="26" height="36" rx="6" fill="#fff" stroke="#65a30d" strokeWidth="2.5" />
          <text x="71" y="42" textAnchor="middle" fontSize="17" fontWeight="900" fill="#3f6212">6</text>
          <text x="100" y="42" textAnchor="middle" fontSize="16" fontWeight="900" fill="#15803d">=10</text>
        </svg>
      );
    case 'quick-math':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <rect x="14" y="16" width="92" height="40" rx="12" fill="#fffbeb" stroke="#f59e0b" strokeWidth="2.5" />
          <text x="60" y="43" textAnchor="middle" fontSize="20" fontWeight="900" fill="#b45309">3 + 4 = ?</text>
        </svg>
      );
    case 'eat-small-fish':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <ellipse cx="36" cy="36" rx="22" ry="16" fill="#06b6d4" stroke="#0e7490" strokeWidth="2.5" />
          <text x="36" y="42" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff">7</text>
          <circle cx="80" cy="24" r="12" fill="#fff" stroke="#22d3ee" strokeWidth="2.5" />
          <text x="80" y="29" textAnchor="middle" fontSize="13" fontWeight="900" fill="#0e7490">2</text>
          <circle cx="100" cy="46" r="12" fill="#fff" stroke="#22d3ee" strokeWidth="2.5" />
          <text x="100" y="51" textAnchor="middle" fontSize="13" fontWeight="900" fill="#0e7490">5</text>
        </svg>
      );
    case 'find-joker':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <rect x="12" y="18" width="24" height="34" rx="5" fill="#60a5fa" stroke="#fff" strokeWidth="2" />
          <rect x="48" y="14" width="26" height="38" rx="6" fill="#fef08a" stroke="#f59e0b" strokeWidth="2.5" />
          <text x="61" y="39" textAnchor="middle" fontSize="16" fontWeight="900" fill="#b45309">王</text>
          <rect x="84" y="18" width="24" height="34" rx="5" fill="#60a5fa" stroke="#fff" strokeWidth="2" />
        </svg>
      );
    case 'multiples':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <rect x="14" y="18" width="28" height="36" rx="6" fill="#fff" stroke="#14b8a6" strokeWidth="2.5" />
          <text x="28" y="42" textAnchor="middle" fontSize="17" fontWeight="900" fill="#0f766e">3</text>
          <text x="60" y="42" textAnchor="middle" fontSize="16" fontWeight="900" fill="#0d9488">×2</text>
          <rect x="78" y="18" width="28" height="36" rx="6" fill="#fff" stroke="#14b8a6" strokeWidth="2.5" />
          <text x="92" y="42" textAnchor="middle" fontSize="17" fontWeight="900" fill="#0f766e">6</text>
        </svg>
      );
    case 'blackjack-21':
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-28" aria-hidden="true">
          <circle cx="38" cy="36" r="20" fill="#fb7185" stroke="#e11d48" strokeWidth="2.5" />
          <text x="38" y="42" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff">21</text>
          <rect x="66" y="28" width="42" height="16" rx="8" fill="#ffe4e6" stroke="#f43f5e" strokeWidth="2" />
          <rect x="68" y="30" width="32" height="12" rx="6" fill="#10b981" />
        </svg>
      );
  }
}
