import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { VITE_WEBSITE_CONNECT_URL: monitorUrl, VITE_WEBSITE_CONNECT_SITE_ID: siteId } = loadEnv(mode, process.cwd(), 'VITE_');
  const websiteConnect = {
    name: 'website-connect-embed',
    transformIndexHtml() {
      return monitorUrl && siteId ? [{
        tag: 'script',
        attrs: { defer: true, src: '/website-connect/connect.js', 'data-monitor-url': monitorUrl, 'data-site-id': siteId },
        injectTo: 'head',
      }] : [];
    },
  };
  return {
    plugins: [react(), websiteConnect],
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
