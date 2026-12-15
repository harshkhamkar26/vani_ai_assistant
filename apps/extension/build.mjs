import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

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
const popupHtml = readFileSync('src/popup.html', 'utf-8').replace('src="popup.tsx"', 'src="popup.js"');
writeFileSync('dist/popup.html', popupHtml, 'utf-8');
console.log('Built Chrome MV3 React extension into apps/extension/dist');
