import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ command }) => {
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

  // Build: package the library from `src/index.ts`
  return {
    plugins: [react()],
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
        formats: ['es', 'umd'],
        fileName: (format, entryName) => {
          if (entryName === 'internal') {
            return format === 'es' ? 'internal' : `internal.${format}`;
          }
          if (format === 'es') return 'hedral-viewer.esm';
          return `hedral-viewer.${format}`;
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


