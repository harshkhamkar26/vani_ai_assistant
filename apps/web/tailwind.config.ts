import type { Config } from 'tailwindcss';
import { tailwindThemeExtend } from '../../packages/design-system/tokens';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: tailwindThemeExtend,
  },
  plugins: [],
} satisfies Config;
