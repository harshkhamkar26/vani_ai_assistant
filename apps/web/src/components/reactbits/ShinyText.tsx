import React from 'react';

export interface ShinyTextProps {
  text: string;
  className?: string;
}

/**
 * React Bits-inspired ShinyText indicator for active AI thinking / synced status.
 */
export function ShinyText({ text, className = '' }: ShinyTextProps) {
  return <span className={`rb-shiny-text ${className}`}>{text}</span>;
}
