import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from 'vite-plugin-pwa';
const preview = process.env.VITE_TARGET === 'preview';
export default defineConfig({
  base: './',
  plugins: [react(), preview ? viteSingleFile() : VitePWA({
    registerType: 'autoUpdate', includeAssets: ['*.png'],
    manifest: { id: './', scope: './', categories: ['productivity', 'lifestyle'], screenshots: [{ src: 'screen-1.png', sizes: '780x1688', type: 'image/png', form_factor: 'narrow', label: 'يومك في قائمة واحدة' }, { src: 'screen-2.png', sizes: '780x1688', type: 'image/png', form_factor: 'narrow', label: 'المرابطة' }], shortcuts: [{ name: 'المهام', url: './#plan-tasks' }, { name: 'المرابطة', url: './#spirit' }], name: 'بُنيان', short_name: 'بُنيان', description: 'ابنِ يومك، واصنع مستقبلك', lang: 'ar', dir: 'rtl', display: 'standalone', start_url: './', background_color: '#143528', theme_color: '#143528', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
    workbox: { importScripts: ['tap.js'], globPatterns: ['**/*.{js,css,html,png,woff2}'], maximumFileSizeToCacheInBytes: 4e6 },
  })],
  build: { outDir: preview ? 'preview' : 'dist', chunkSizeWarningLimit: 3000 },
});
