import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  const { VITE_WEBSITE_CONNECT_URL: monitorUrl, VITE_WEBSITE_CONNECT_SITE_ID: siteId, VITE_WEBSITE_CONNECT_PROOF: proof } = loadEnv(mode, process.cwd(), 'VITE_');
  const websiteConnect = {
    name: 'website-connect-embed',
    transformIndexHtml() {
      return monitorUrl && siteId ? [{
        tag: 'script',
        attrs: { defer: true, src: '/website-connect/connect.js', 'data-monitor-url': monitorUrl, 'data-site-id': siteId },
        injectTo: 'head',
      }, ...(proof ? [{ tag: 'meta', attrs: { name: 'coolkits-site-verification', content: proof }, injectTo: 'head' }] : [])] : [];
    },
  };
  return {
    plugins: [react(), websiteConnect],
    ...(command === 'serve' && siteId && /^http:\/\/127\.0\.0\.1:\d+$/.test(monitorUrl) && {
      server: {
        proxy: {
          '^/api/v1/(?:website-connect|agents/[0-9a-f-]+|chat/(?:conversations(?:/[0-9a-f-]+/messages)?|messages))(?:\\?|$)': {
            target: monitorUrl,
            changeOrigin: true,
            bypass(req, res) {
              const host = req.headers.host;
              if (!/^127\.0\.0\.1:\d+$/.test(host) ||
                  (req.headers.origin && req.headers.origin !== `http://${host}`) ||
                  (req.method === 'POST' && req.headers.origin !== `http://${host}`)) {
                res.writeHead(403).end();
                return req.url;
              }
            },
            configure(proxy) {
              proxy.on('proxyReq', (outgoing, incoming) => {
                if (incoming.headers.origin) outgoing.setHeader('Origin', monitorUrl);
              });
            },
          },
        },
      },
    }),
    build:{
      rollupOptions:{
        output:{
          manualChunks(id){
            if(id.includes('/three/build/three.core.js'))return 'three-core';
            if(id.includes('/three/build/three.module.js'))return 'three-renderer';
            if(id.includes('/node_modules/')&&/\/(react|react-dom|scheduler)\//.test(id))return 'react';
          },
        },
      },
    },
  };
});
