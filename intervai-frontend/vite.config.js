import process from 'node:process';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

import { reticle } from '@reticlehq/core/vite';
export default defineConfig(({ mode }) => {
  const env    = loadEnv(mode, process.cwd(), '');
  const apiUrl = env.VITE_API_URL || 'http://localhost:8000';

  const enableReticle = env.VITE_ENABLE_RETICLE === 'true';

  return {
    plugins: [
      ...(enableReticle ? [reticle({ port: 4400, inject: false })] : []),
      react()
    ],

    optimizeDeps: {
      include: ['recharts', 'decimal.js-light']
    },

    server: {
      port: 5173,
      proxy: {
        '/auth': {
          target: apiUrl,
          changeOrigin: true,
          bypass: (req) => {
            if (req.headers.accept?.includes('html')) {
              return '/index.html';
            }
          }
        },
        '/interviews': {
          target: apiUrl,
          changeOrigin: true,
          bypass: (req) => {
            if (req.headers.accept?.includes('html')) {
              return '/index.html';
            }
          }
        },
        '/results': {
          target: apiUrl,
          changeOrigin: true,
          bypass: (req) => {
            if (req.headers.accept?.includes('html')) {
              return '/index.html';
            }
          }
        },
        '/users': {
          target: apiUrl,
          changeOrigin: true,
          bypass: (req) => {
            if (req.headers.accept?.includes('html')) {
              return '/index.html';
            }
          }
        },
        '/admin': {
          target: apiUrl,
          changeOrigin: true,
          bypass: (req) => {
            if (req.headers.accept?.includes('html')) {
              return '/index.html';
            }
          }
        },
        '/resume': {
          target: apiUrl,
          changeOrigin: true,
          bypass: (req) => {
            if (req.headers.accept?.includes('html')) {
              return '/index.html';
            }
          }
        },
        '/coding': {
          target: apiUrl,
          changeOrigin: true,
          bypass: (req) => {
            if (req.headers.accept?.includes('html')) {
              return '/index.html';
            }
          }
        },
        '/integrity': {
          target: apiUrl,
          changeOrigin: true,
          bypass: (req) => {
            if (req.headers.accept?.includes('html')) {
              return '/index.html';
            }
          }
        },
      },
    },

    build: {
      outDir              : 'dist',
      sourcemap           : mode !== 'production',
      chunkSizeWarningLimit: 800,
    },

    define: {
      __APP_VERSION__: JSON.stringify(env.VITE_APP_VERSION || '1.0.0'),
    },
  };
});
