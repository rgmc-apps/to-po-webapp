import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';
import { execSync } from 'node:child_process';
import { APP_VERSION } from './src/version';

function getGitSha(): string | null {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim() || null;
  } catch {
    return null;
  }
}

function getBuildId(): string {
  const sha = getGitSha();
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  return sha ? `${sha} · ${timestamp}` : timestamp;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_API_BASE_URL;

  return {
    plugins: [
      vue(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        includeAssets: ['static/icon.svg'],
        manifest: {
          name: 'RGMC Transfer Order / Pull Out Web Application',
          short_name: 'TO/PO',
          description: 'RGMC Transfer Order & Pull Out Web App',
          theme_color: '#10202e',
          background_color: '#10202e',
          display: 'standalone',
          start_url: '/',
          icons: [
            { src: '/static/icon.svg', sizes: 'any', type: 'image/svg+xml' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/bc\//],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    define: {
      __APP_VERSION__: JSON.stringify(APP_VERSION),
      __APP_BUILD__:   JSON.stringify(getBuildId()),
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/bcryptjs/')) return undefined;
            if (id.includes('/@ionic/') || id.includes('/ionicons/')) return 'ionic';
            if (id.includes('/vue') || id.includes('/pinia/') || id.includes('/@vue/')) return 'vue';
            return 'vendor';
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 8101,
      proxy: proxyTarget
        ? {
            '/bc':       { target: proxyTarget, changeOrigin: true, secure: true },
            '/internal': { target: proxyTarget, changeOrigin: true, secure: true },
            '/tasks':    { target: proxyTarget, changeOrigin: true, secure: true },
          }
        : undefined,
    },
  };
});
