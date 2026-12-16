import React from 'react';

interface VaniCompanionOrbProps {
  size?: 'sm' | 'md' | 'lg';
  listening?: boolean;
  moodLabel?: string;
}

/**
 * Tactile 3D-feel Vani Companion Mascot inspired by Video 1's character onboarding,
 * tailored to Vani's warm ceramic, terracotta, and sage identity.
 */
export function VaniCompanionOrb({
  size = 'md',
  listening = false,
  moodLabel = 'hi-Latn · Ready',
}: VaniCompanionOrbProps) {
  const dim = size === 'lg' ? 168 : size === 'sm' ? 88 : 128;

  return (
    <div
      className="relative inline-flex flex-col items-center justify-center select-none"
      aria-label={`Vani Companion (${moodLabel})`}
    >
      {/* Ambient aura */}
      <div
        className={`pointer-events-none absolute rounded-full blur-2xl transition-opacity duration-500 ${
          listening ? 'opacity-85' : 'opacity-50'
        }`}
        style={{
          width: dim * 1.25,
          height: dim * 1.25,
          background:
            'radial-gradient(circle, rgba(179,66,34,0.38) 0%, rgba(31,91,72,0.24) 55%, transparent 75%)',
        }}
      />

      <div className="vani-float relative" style={{ width: dim, height: dim }}>
        <svg viewBox="0 0 160 160" className="h-full w-full drop-shadow-[0_18px_28px_rgba(30,25,21,0.22)]">
          <defs>
            <radialGradient id="vaniBodyGrad" cx="35%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="55%" stopColor="#F2E7D8" />
              <stop offset="100%" stopColor="#D6C3AE" />
            </radialGradient>
            <linearGradient id="vaniVisorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1E1915" />
              <stop offset="100%" stopColor="#352B24" />
            </linearGradient>
            <linearGradient id="vaniAccentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#B34222" />
              <stop offset="100%" stopColor="#EE7B5A" />
            </linearGradient>
          </defs>

          {/* Antenna stem & glowing tip */}
          <line x1="80" y1="14" x2="80" y2="30" stroke="#B34222" strokeWidth="4" strokeLinecap="round" />
          <circle cx="80" cy="12" r="6" fill="url(#vaniAccentGrad)" />

          {/* Side audio pods */}
          <rect x="16" y="64" width="12" height="34" rx="6" fill="#1F5B48" />
          <rect x="132" y="64" width="12" height="34" rx="6" fill="#1F5B48" />

          {/* Main ceramic sphere head/body */}
          <rect x="26" y="28" width="108" height="104" rx="44" fill="url(#vaniBodyGrad)" stroke="#E4D7C5" strokeWidth="2" />

          {/* Terracotta collar ring */}
          <path d="M 48 124 Q 80 134 112 124" fill="none" stroke="url(#vaniAccentGrad)" strokeWidth="5" strokeLinecap="round" />

          {/* Dark OLED face visor */}
          <rect x="40" y="50" width="80" height="52" rx="22" fill="url(#vaniVisorGrad)" />

          {/* Expressive eyes */}
          <ellipse cx="64" cy="74" rx="7.5" ry={listening ? 9 : 7.5} fill="#FAF6EE" />
          <ellipse cx="96" cy="74" rx="7.5" ry={listening ? 9 : 7.5} fill="#FAF6EE" />
          <circle cx="65.5" cy="73" r="3" fill="#B34222" />
          <circle cx="97.5" cy="73" r="3" fill="#B34222" />

          {/* Gentle voice waveform / smile */}
          {listening ? (
            <g fill="#5EC29F">
              <rect x="66" y="88" width="4" height="8" rx="2" />
              <rect x="74" y="84" width="4" height="14" rx="2" />
              <rect x="82" y="86" width="4" height="10" rx="2" />
              <rect x="90" y="88" width="4" height="7" rx="2" />
            </g>
          ) : (
            <path d="M 70 90 Q 80 96 90 90" fill="none" stroke="#EE7B5A" strokeWidth="3" strokeLinecap="round" />
          )}
        </svg>
      </div>

      {moodLabel && (
        <span className="mt-2 rounded-full border border-[var(--vani-border-strong)] bg-[var(--vani-bg-surface)] px-3 py-0.5 text-[11px] font-semibold text-vani-inkSoft shadow-sm">
          {moodLabel}
        </span>
      )}
    </div>
  );
}
