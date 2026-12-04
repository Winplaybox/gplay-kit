import { defineConfig } from 'tsup';
export default defineConfig([
  { entry: ['src/index.ts'], format: ['esm', 'cjs'], dts: true, clean: true, target: 'es2022', sourcemap: true },
  { entry: ['src/cli.ts'], format: ['esm'], target: 'node18', banner: { js: '#!/usr/bin/env node' } }
]);
