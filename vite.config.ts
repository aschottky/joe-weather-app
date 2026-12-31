import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Serves api/<name>.ts in `vite dev` by calling its exported GET/POST/PUT(Request), the same
 * web-standard handlers Vercel runs, so local dev needs no `vercel dev`. /api/auth/<path>
 * goes to api/auth.ts as-is (on Vercel a rewrite does that). Server env (DATABASE_URL,
 * BETTER_AUTH_SECRET...) comes from .env.local, which `vercel env pull` writes.
 */
function devApi(): Plugin {
  return {
    name: 'joe-dev-api',
    configureServer(server) {
      for (const [k, v] of Object.entries(loadEnv(server.config.mode, process.cwd(), ''))) process.env[k] ??= v;
      server.middlewares.use('/api', async (req, res, next) => {
        const name = (req.url ?? '').split('?')[0].replace(/^\/+/, '').split('/')[0];
        if (!/^[a-z][a-z0-9-]*$/.test(name)) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${name}.ts`);
          const handler = mod[req.method ?? 'GET'];
          if (typeof handler !== 'function') return next();
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
          const body = chunks.length && req.method !== 'GET' && req.method !== 'HEAD' ? Buffer.concat(chunks) : undefined;
          const response: Response = await handler(new Request(`http://${req.headers.host}${req.originalUrl}`, { method: req.method, headers, body }));
          res.statusCode = response.status;
          response.headers.forEach((v, k) => { if (k !== 'set-cookie') res.setHeader(k, v); });
          const cookies = response.headers.getSetCookie?.() ?? [];
          if (cookies.length) res.setHeader('set-cookie', cookies);
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.ssrFixStacktrace(err as Error);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: (err as Error).message }));
        }
      });
    },
  };
}

// Absolute site URL for the share tags in index.html (%VITE_SITE_URL%).
process.env.VITE_SITE_URL ??= `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'joeweather.app'}`;

export default defineConfig({
  plugins: [
    react(),
    devApi(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Joe Weather',
        short_name: 'Joe Weather',
        description: 'Joe finds your best days to get outside: surf, fish, hunt, hike, ski and more.',
        theme_color: '#FAF6EE',
        background_color: '#FAF6EE',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // Photography: cache on first view so the app still looks right offline.
            urlPattern: ({ url }) => url.pathname.startsWith('/img/'),
            handler: 'CacheFirst',
            options: { cacheName: 'photos', expiration: { maxEntries: 40, maxAgeSeconds: 30 * 86400 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/forecast'),
            handler: 'NetworkFirst',
            options: { cacheName: 'forecasts', networkTimeoutSeconds: 10, expiration: { maxEntries: 40, maxAgeSeconds: 86400 } },
          },
        ],
      },
    }),
  ],
});
