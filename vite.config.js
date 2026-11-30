import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

// Runs the Vercel functions in /api during `npm run dev`, so the whole app
// (including server-side keys) works locally without the Vercel CLI.
function vercelApiInDev() {
  return {
    name: "vercel-api-in-dev",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, "http://localhost");
        const match = url.pathname.match(/^\/api\/([a-z0-9-]+)$/i);
        if (!match) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${match[1]}.js`);
          const handler = mod[req.method];
          if (!handler) {
            res.statusCode = 405;
            return res.end();
          }
          const chunks = [];
          for await (const c of req) chunks.push(c);
          const request = new Request(url, {
            method: req.method,
            headers: req.headers,
            body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks),
          });
          const response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.config.logger.error(`[api] ${err.stack || err}`);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: "Local API error" }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Give the local API handlers every .env value (server side only:
  // nothing without the VITE_ prefix is ever bundled into the browser).
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""));

  return {
    plugins: [react(), vercelApiInDev()],
    css: {
      postcss: { plugins: [tailwindcss(), autoprefixer()] },
    },
    optimizeDeps: { exclude: ["@huggingface/transformers"] },
  };
});
