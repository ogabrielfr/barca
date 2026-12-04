import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// Contrato do carregador UOL: assets/index.js e assets/index.css com nomes fixos.
export default defineConfig({
  base: "./",
  plugins: [vue()],
  build: {
    outDir: "dist",
    assetsDir: "assets",
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: "assets/index.js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: (info) =>
          info.names?.some((n) => n.endsWith(".css")) ? "assets/index.css" : "assets/[name][extname]",
      },
    },
  },
});
