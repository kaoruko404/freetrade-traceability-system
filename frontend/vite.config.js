import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

const proxy = {
  '/api': {
    target: 'http://127.0.0.1:4000',
    changeOrigin: true,
  },
};

// 开发与正式预览都将 /api 转发至业务后端 4000 端口
export default defineConfig({
  plugins: [vue()],
  server: {
    host: '127.0.0.1',
    port: 5174,
    proxy,
  },
  preview: {
    host: '127.0.0.1',
    port: 5175,
    proxy,
  },
});
