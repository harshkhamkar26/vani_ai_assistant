import React, { useState } from 'react';

export interface DockItem {
  id: string;
  label: string;
  badge?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export interface DockProps {
  items: DockItem[];
  ariaLabel?: string;
}

/**
 * React Bits-inspired magnification Dock adapted for accessible writing actions.
 */
export function Dock({ items, ariaLabel = 'Quick actions dock' }: DockProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <div
      role="toolbar"
      aria-label={ariaLabel}
      onMouseLeave={() => setHoveredIdx(null)}
      className="rb-dock inline-flex flex-wrap items-end gap-2 rounded-2xl border border-[var(--vani-border)] bg-[var(--vani-bg-subtle)] p-2"
    >
      {items.map((item, idx) => {
        const distance = hoveredIdx === null ? 99 : Math.abs(hoveredIdx - idx);
        const scale = distance === 0 ? 1.07 : distance === 1 ? 1.03 : 1;
        return (
          <button
            key={item.id}
            type="button"
            disabled={item.disabled}
            aria-pressed={item.active}
            onMouseEnter={() => setHoveredIdx(idx)}
            onClick={item.onClick}
            style={{ transform: `scale(${scale})` }}
            className={`vani-btn rb-dock-btn transition-transform duration-150 ${
              item.active ? 'vani-btn--primary' : 'vani-btn--secondary'
            }`}
          >
            <span>{item.label}</span>
            {item.badge && (
              <span className="rounded-full bg-[var(--vani-accent-primary-soft)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-vani-terracotta">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
