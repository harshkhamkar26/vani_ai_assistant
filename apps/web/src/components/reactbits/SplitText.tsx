import React, { useEffect, useState } from 'react';

export interface SplitTextProps {
  text: string;
  accentSuffix?: string;
  className?: string;
  delayMs?: number;
}

/**
 * React Bits-inspired SplitText reveal tuned for Direction B editorial headlines.
 * Respects prefers-reduced-motion by rendering all words immediately.
 */
export function SplitText({ text, accentSuffix, className = '', delayMs = 45 }: SplitTextProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const words = text.split(/\s+/).filter(Boolean);
  const accentWords = accentSuffix ? accentSuffix.split(/\s+/).filter(Boolean) : [];

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] ${className}`}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className={reducedMotion ? '' : 'rb-split-word'}
          style={reducedMotion ? undefined : { animationDelay: `${idx * delayMs}ms` }}
        >
          {word}
        </span>
      ))}
      {accentWords.map((word, idx) => (
        <em
          key={`accent-${word}-${idx}`}
          className={`not-italic text-vani-terracotta italic ${reducedMotion ? '' : 'rb-split-word'}`}
          style={reducedMotion ? undefined : { animationDelay: `${(words.length + idx) * delayMs}ms` }}
        >
          {word}
        </em>
      ))}
    </span>
  );
}
