import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// Contrato do carregador UOL: assets/index.js e assets/index.css com nomes fixos.
// `--mode artifact` gera uma prévia para o artifact do Claude, cujo quadro bloqueia
// folhas de estilo externas (a UOLtext cai para Arial) e downloads diretos.
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [
    vue(),
    {
      name: "artifact-html",
      transformIndexHtml(html) {
        if (mode !== "artifact") return html;
        return html.replace(/\s*<!--[^>]*-->\s*<link rel="stylesheet" href="https:\/\/jsuol[^>]+>/, "");
      },
    },
  ],
  build: {
    outDir: mode === "artifact" ? "dist-artifact" : "dist",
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
}));
