import { createApp } from "vue";
import App from "./App.vue";
import bundledData from "./data/elenco-2027.json";
import { normalizeData } from "./lib/data.js";
import "./style.css";

// Produção: o host pode injetar window.GAME_DATA; se faltar ou vier sem times válidos,
// vale o JSON do próprio pacote (sr./data/elenco-2027.json).
let data = null;
try {
  if (window.GAME_DATA) data = normalizeData(window.GAME_DATA);
} catch (e) {
  data = null;
}
if (!data || !data.teams.length) data = normalizeData(bundledData);

createApp(App, { data }).mount("#app");
