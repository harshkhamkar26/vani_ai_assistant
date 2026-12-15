export type VaniThemeMode = 'light' | 'dark';

export interface VaniColorPalette {
  bgCanvas: string;
  bgSurface: string;
  bgSubtle: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  accentPrimary: string;
  accentPrimaryHover: string;
  accentPrimaryFg: string;
  accentPrimarySoft: string;
  accentConfirm: string;
  accentConfirmHover: string;
  accentConfirmFg: string;
  accentConfirmSoft: string;
  accentConfirmSoftFg: string;
  danger: string;
  dangerSoft: string;
  focusRing: string;
  border: string;
  borderStrong: string;
}

export const vaniThemes: Record<VaniThemeMode, VaniColorPalette> = {
  light: {
    bgCanvas: '#FAF6EE',
    bgSurface: '#FFFDF8',
    bgSubtle: '#F2EBE0',
    inkPrimary: '#1E1915',
    inkSecondary: '#554C43',
    inkMuted: '#6B6156',
    accentPrimary: '#B34222',
    accentPrimaryHover: '#98361A',
    accentPrimaryFg: '#FFFFFF',
    accentPrimarySoft: '#FAEAE5',
    accentConfirm: '#1F5B48',
    accentConfirmHover: '#174637',
    accentConfirmFg: '#FFFFFF',
    accentConfirmSoft: '#E6F2ED',
    accentConfirmSoftFg: '#184B3B',
    danger: '#A62626',
    dangerSoft: '#FDF2F2',
    focusRing: '#B34222',
    border: 'rgba(30, 25, 21, 0.14)',
    borderStrong: 'rgba(30, 25, 21, 0.28)',
  },
  dark: {
    bgCanvas: '#171411',
    bgSurface: '#211C18',
    bgSubtle: '#2A241E',
    inkPrimary: '#F6F0E6',
    inkSecondary: '#CEC4B8',
    inkMuted: '#A69B8F',
    accentPrimary: '#EE7B5A',
    accentPrimaryHover: '#F39074',
    accentPrimaryFg: '#171411',
    accentPrimarySoft: 'rgba(238, 123, 90, 0.18)',
    accentConfirm: '#5EC29F',
    accentConfirmHover: '#77D0B0',
    accentConfirmFg: '#171411',
    accentConfirmSoft: 'rgba(94, 194, 159, 0.16)',
    accentConfirmSoftFg: '#7DE0BD',
    danger: '#F87171',
    dangerSoft: '#2F1919',
    focusRing: '#EE7B5A',
    border: 'rgba(246, 240, 230, 0.14)',
    borderStrong: 'rgba(246, 240, 230, 0.28)',
  },
};

export const vaniTypography = {
  fontEditorial: "'Fraunces', Georgia, 'Times New Roman', serif",
  fontSans: "'Plus Jakarta Sans', 'Noto Sans Devanagari', 'Noto Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  sizes: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.1875rem',
    xl: '1.625rem',
  },
  lineHeights: {
    tight: 1.25,
    base: 1.55,
  },
} as const;

export const vaniSpacing = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
} as const;

export const vaniRadii = {
  sm: '8px',
  md: '10px',
  lg: '16px',
  xl: '20px',
  pill: '9999px',
} as const;

export const vaniMotion = {
  easeEditorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
  durationFast: '160ms',
  durationBase: '260ms',
} as const;

export const tailwindThemeExtend = {
  fontFamily: {
    editorial: ['Fraunces', 'Georgia', 'serif'],
    sans: ['Plus Jakarta Sans', 'Noto Sans Devanagari', 'sans-serif'],
  },
  colors: {
    vani: {
      canvas: 'var(--vani-bg-canvas)',
      surface: 'var(--vani-bg-surface)',
      subtle: 'var(--vani-bg-subtle)',
      ink: 'var(--vani-ink-primary)',
      inkSoft: 'var(--vani-ink-secondary)',
      inkMuted: 'var(--vani-ink-muted)',
      terracotta: 'var(--vani-accent-primary)',
      sage: 'var(--vani-accent-confirm)',
      danger: 'var(--vani-danger)',
    },
  },
  borderRadius: {
    vaniSm: 'var(--vani-radius-sm)',
    vaniMd: 'var(--vani-radius-md)',
    vaniLg: 'var(--vani-radius-lg)',
    vaniXl: 'var(--vani-radius-xl)',
  },
} as const;
