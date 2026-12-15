import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('dist', { recursive: true });

await build({
  entryPoints: ['src/background.ts', 'src/content.ts', 'src/popup.ts'],
  outdir: 'dist',
  bundle: true,
  format: 'esm',
  target: 'chrome120',
  loader: { '.css': 'text' },
  minify: false,
});

copyFileSync('manifest.json', 'dist/manifest.json');
copyFileSync('src/popup.html', 'dist/popup.html');
console.log('Built Chrome MV3 extension into apps/extension/dist');
