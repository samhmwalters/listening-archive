import { defineConfig } from 'vite';
import fs from 'node:fs';

// While developing, DEV_ZIPS can point at real exports (colon separated). It is never part of a build.
const devZips = (process.env.DEV_ZIPS || '').split(':').filter(Boolean);

export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 },
  plugins: [{
    name: 'dev-export',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__dev/zip', (req, res) => {
        const p = devZips[+(req.url || '').replace(/\D/g, '') || 0];
        if (!p || !fs.existsSync(p)) { res.statusCode = 404; return res.end(); }
        res.setHeader('content-type', 'application/zip'); fs.createReadStream(p).pipe(res);
      });
    }
  }]
});
