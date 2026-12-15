# Phase 4: Design System — Direction B (Premium Creative Companion)

**Project:** Multilingual AI Communication Companion  
**Direction:** Direction B — Editorial Ink-on-Paper Companion  
**Phase:** Phase 4 — Design System  
**Date:** December 15, 2026  
**Status:** Design tokens & CSS/TS component primitives **Implemented** in `packages/design-system/` (`WCAG AA` contrast verified via Python luminance audit; interactive React/Extension wiring **Planned** for Phase 7).

---

## 1. Design Philosophy & Principles

1. **Calm Ink on Warm Paper:** Warm parchment surfaces (`#FAF6EE`) paired with deep espresso ink (`#1E1915`) deliver **16.17:1** contrast without harsh pure-white glare—critical for long reading/writing sessions and older users (Persona 4).
2. **Human Labels Over Jargon:** Every icon-assisted control carries plain everyday text (*Say It Better*, *Use This*, *Go Back (Undo)*, *See Another Way*). Zero prompt engineering or grammar terminology.
3. **Never Surprises, Never Auto-Sends:** Suggestions always render inside a clear Before/After comparison card with explicit confirmation (`Use This`) and reversible state (`Go Back (Undo)`).
4. **Shadow DOM Ready:** All CSS tokens target both `:root` (for the web dashboard) and `:host` (for Chrome Extension Shadow DOM encapsulation) with `--vani-*` prefixed custom properties so host-page styles never bleed in or out.

---

## 2. Design Tokens (`packages/design-system/tokens.css` & `tokens.ts`)

### 2.1 Color System & Verified WCAG AA Contrast

#### Light Theme (`[data-theme="light"]` / default)
| Token | Hex Value | Role | Verified Contrast vs. Surface |
| :--- | :--- | :--- | :--- |
| `--vani-bg-canvas` | `#FAF6EE` | Primary warm parchment canvas | — |
| `--vani-bg-surface` | `#FFFDF8` | Elevated card / popover paper | — |
| `--vani-bg-subtle` | `#F2EBE0` | Header bands, secondary chips, hover wells | — |
| `--vani-ink-primary` | `#1E1915` | Primary body & headline ink | **16.17:1** on canvas · **17.14:1** on surface (AA/AAA) |
| `--vani-ink-secondary` | `#554C43` | Subheadings, secondary labels, original text | **7.79:1** on canvas (AA/AAA) |
| `--vani-ink-muted` | `#6B6156` | Captions, metadata, helper descriptions *(upgraded from `#84796E` during AA audit)* | **5.62:1** on canvas (AA Pass) |
| `--vani-accent-primary` | `#B34222` | Terracotta primary trigger & editorial kicker | **5.55:1** on surface · **5.65:1** w/ `#FFFFFF` text |
| `--vani-accent-primary-hover` | `#98361A` | Terracotta hover/active press | **6.97:1** w/ `#FFFFFF` text |
| `--vani-accent-primary-soft` | `#FAEAE5` | Soft terracotta tint for active badges | — |
| `--vani-accent-confirm` | `#1F5B48` | Botanical forest sage ("Use This" / accepted) | **7.80:1** on surface · **7.93:1** w/ `#FFFFFF` text |
| `--vani-accent-confirm-hover` | `#174637` | Botanical sage hover state | **10.15:1** w/ `#FFFFFF` text |
| `--vani-accent-confirm-soft` | `#E6F2ED` | Reassurance note & privacy shield tint (`#184B3B` text) | **8.67:1** |
| `--vani-danger` | `#A62626` | Error text, invalid state, destructive action | **6.55:1** on `#FDF2F2` |
| `--vani-danger-soft` | `#FDF2F2` | Error banner background | — |
| `--vani-focus-ring` | `#B34222` | Keyboard `:focus-visible` 2px outer ring (`2px` offset) | High visibility against `#FAF6EE` & `#FFFDF8` |
| `--vani-border` | `rgba(30, 25, 21, 0.14)` | Standard `1px` structural hairline | — |
| `--vani-border-strong` | `rgba(30, 25, 21, 0.28)` | Input borders, disabled outlines | — |

#### Dark Theme (`[data-theme="dark"]` / `.dark`)
| Token | Hex Value | Role | Verified Contrast vs. Surface |
| :--- | :--- | :--- | :--- |
| `--vani-bg-canvas` | `#171411` | Warm obsidian-charcoal canvas | — |
| `--vani-bg-surface` | `#211C18` | Elevated dark card surface | — |
| `--vani-bg-subtle` | `#2A241E` | Dark header bands & chip hover wells | — |
| `--vani-ink-primary` | `#F6F0E6` | Warm cream primary text | **16.19:1** on canvas · **14.89:1** on surface |
| `--vani-ink-secondary` | `#CEC4B8` | Secondary readable copy | **9.82:1** on surface |
| `--vani-ink-muted` | `#A69B8F` | Muted metadata & captions | **6.20:1** on surface |
| `--vani-accent-primary` | `#EE7B5A` | Warm coral-terracotta (dark ink `#171411` inside filled buttons) | **6.12:1** on surface · **6.65:1** w/ `#171411` text |
| `--vani-accent-confirm` | `#5EC29F` | Luminous botanical sage (dark ink `#171411` inside filled buttons) | **7.79:1** on surface · **8.47:1** w/ `#171411` text |
| `--vani-danger` | `#F87171` | Dark-theme error text | **5.96:1** on `#2F1919` |

---

### 2.2 Typography Scale & Script Resilience
- **Editorial Display / Suggested Output (`--vani-font-editorial`):** `'Fraunces', Georgia, 'Times New Roman', serif`  
  Used for calm studio headers and the suggested phrasing reading block so transformed prose feels literary and human rather than clinical.
- **UI & Multilingual Body (`--vani-font-sans`):** `'Plus Jakarta Sans', 'Noto Sans Devanagari', 'Noto Sans', -apple-system, BlinkMacSystemFont, sans-serif`  
  Includes explicit fallback coverage for Indic scripts (Hindi/Marathi Devanagari, Gujarati, Tamil, Telugu, Bengali, Punjabi) and global scripts so mixed-script text renders without jarring box/fallback jumps.
- **Type Scale:**
  - `--vani-text-xs`: `0.75rem` (`12px`) — micro badges & uppercase labels (minimum readable floor; never below `12px` for interactive controls)
  - `--vani-text-sm`: `0.875rem` (`14px`) — buttons, outcome chips, secondary original text
  - `--vani-text-base`: `1rem` (`16px`) — standard body, inputs, extension popup copy
  - `--vani-text-lg`: `1.1875rem` (`19px`) — suggested output reading block (`line-height: 1.55`)
  - `--vani-text-xl`: `1.625rem` (`26px`) — dashboard & studio section headers

---

### 2.3 Spacing, Radius, Elevation & Motion

- **Spacing Scale (`4px` base):** `--vani-space-1: 4px`, `--vani-space-2: 8px`, `--vani-space-3: 12px`, `--vani-space-4: 16px`, `--vani-space-5: 20px`, `--vani-space-6: 24px`, `--vani-space-8: 32px`.
- **Border Radii:**
  - `--vani-radius-sm`: `8px` (error banners, inline code notes)
  - `--vani-radius-md`: `10px` (action buttons: *Use This*, *Copy*, *Undo*)
  - `--vani-radius-lg`: `16px` (suggestion cards, settings panels)
  - `--vani-radius-xl`: `20px` (extension pocket popup, mobile bottom sheet)
  - `--vani-radius-pill`: `9999px` (floating nib toolbar, tone chips, switches)
- **Motion & Reduced-Motion Guarantee:**
  - `--vani-ease`: `cubic-bezier(0.22, 1, 0.36, 1)`
  - `--vani-duration-fast`: `160ms` (hover/focus shifts)
  - `--vani-duration-base`: `260ms` (floating toolbar & suggestion card reveal)
  - `@media (prefers-reduced-motion: reduce)` disables transforms, shimmer skeletons, and transitions globally, falling back to instant state swaps.

---

## 3. Core Components & State Matrix

All core components are implemented in `packages/design-system/components.css` with explicit styling for all 6 required states:

| Component | Default | Hover | Focus (`:focus-visible`) | Loading | Error | Disabled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`Button` (`.vani-btn` / `--confirm` / `--primary` / `--secondary`)** | High-contrast solid or parchment border, min-height `40px` desktop / `44px` touch | Subtle darken (`--hover`) without layout shift | `2px` solid `--vani-focus-ring` + `2px` offset | `.is-loading` shows accessible spinner + `aria-busy="true"` + locked width | `.is-error` terracotta/danger border + retry label | `disabled` / `aria-disabled="true"` at `0.48` opacity, `cursor: not-allowed` |
| **`OutcomeChip` (`.vani-chip`)** | Pill border, readable `14px` label | Warm `--bg-subtle` fill | Focus ring + `aria-pressed` state | Pulsing subtle opacity (`is-loading`) | Error outline when rewrite failed | Dimmed + non-clickable |
| **`FloatingToolbar` (`.vani-toolbar`)** | Anchored pill with 3–4 primary actions + context badge | Per-button hover highlight | Roving `tabindex` / `ArrowLeft` & `ArrowRight` support + visible focus ring | Inline `"Refining..."` status chip with spinner | Compact inline retry banner inside toolbar | Hidden/dormant on blocked banking sites (`data-blocked="true"`) |
| **`SuggestionCard` (`.vani-card`)** | Header (`role="region"`), tone strip, Original vs. Suggested stack, footer actions | Subtle control elevation | Full `Tab` order + `Esc` dismiss + `Enter` on focused action | Skeleton lines (`.vani-skeleton`) with `aria-busy="true"` & `aria-live="polite"` | Calm `.vani-alert-error` banner with plain-language fix (*"Couldn't reach AI helper. Check internet and try again."*) + **Retry** button | Action buttons disabled while loading or empty |
| **`ContextBadge` (`.vani-context-badge`)** | Shows auto-detected audience (*Writing to: Professor*) | Warm tint lift | Focus ring + `aria-expanded` menu state | Syncing icon | Fallback to `"General"` if detection unavailable | Read-only lock indicator |
| **`ToggleSwitch` (`.vani-switch`)** | `44×24px` tactile track (`role="switch"`, `aria-checked`) | Track border darkens | Focus ring around outer track | Pending sync pulse | Reverts & shows inline error note | `0.48` opacity, non-interactive |

---

## 4. Accessibility Targets & Verification Checklist

- [x] **WCAG AA Contrast:** Every foreground/background pair in both Light and Dark themes verified mathematically at **≥ 5.55:1** (all exceeding the `4.5:1` AA normal-text bar).
- [x] **Keyboard Navigation:** Semantic `<button>`, `<select>`, and `role="switch"`/`role="toolbar"` elements; visible `:focus-visible` outline (`2px` solid, `2px` offset); `Escape` dismissal support.
- [x] **Screen-Reader Labels:** `aria-live="polite"` on suggestion output and status banners, `aria-busy="true"` during loading, explicit `aria-label` on icon-only close buttons and switches.
- [x] **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` strips transitions and skeleton animations.
- [x] **Touch Targets:** Mobile and primary interactive controls meet `≥ 44px` height/hit-area guidelines.
