import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(async ({ command }) => {
  const withAnalyzer = process.env.ANALYZE === '1';
  const buildPlugins = [react()];
  if (command !== 'serve' && withAnalyzer) {
    const { visualizer } = await import('rollup-plugin-visualizer');
    buildPlugins.push(
      visualizer({
        filename: 'dist/stats.html',
        gzipSize: true,
        open: false,
      })
    );
  }

  // Dev server: serve the playground `index.html` + `src/main.tsx`
  if (command === 'serve') {
    return {
      plugins: [react()],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, './src'),
        },
      },
    };
  }

  // Build and test: package the library from `src/index.ts`
  return {
    plugins: buildPlugins,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      lib: {
        entry: {
          index: path.resolve(__dirname, 'src/index.ts'),
          internal: path.resolve(__dirname, 'src/internal.ts'),
        },
        name: 'HedralViewer',
        formats: ['es'],
        fileName: (_format, entryName) => {
          if (entryName === 'internal') {
            return 'internal.js';
          }
          return 'hedral-viewer.esm.js';
        },
      },
      rollupOptions: {
        external: [
          'react',
          'react-dom',
          'three',
          '@react-three/fiber',
          '@react-three/drei',
          'zustand',
        ],
        output: {
          globals: {
            react: 'React',
            'react-dom': 'ReactDOM',
            three: 'THREE',
          },
        },
      },
    },
  };
});


