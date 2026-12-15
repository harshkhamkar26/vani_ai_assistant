import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('dist', { recursive: true });

await build({
  entryPoints: ['src/background.ts', 'src/content.tsx', 'src/popup.tsx'],
  outdir: 'dist',
  bundle: true,
  format: 'esm',
  target: 'chrome120',
  loader: { '.css': 'text' },
  minify: true,
});

copyFileSync('manifest.json', 'dist/manifest.json');
copyFileSync('src/popup.html', 'dist/popup.html');
console.log('Built Chrome MV3 React extension into apps/extension/dist');
