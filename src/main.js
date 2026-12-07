import { createApp } from "vue";
import App from "./App.vue";
import bundledData from "./data/elenco-2027.json";
import bundledLoans from "./data/retornos-emprestimo-2027.json";
import { normalizeData } from "./lib/data.js";
import "./style.css";

// Produção: o host pode injetar window.GAME_DATA; se faltar ou vier sem times válidos,
// vale o JSON do próprio pacote (src/data/elenco-2027.json). Quem volta de empréstimo vem de
// src/data/retornos-emprestimo-2027.json, a menos que o time traga a própria lista
// "voltam-de-emprestimo".
let data = null;
try {
  if (window.GAME_DATA) data = normalizeData(window.GAME_DATA, bundledLoans);
} catch (e) {
  data = null;
}
if (!data || !data.teams.length) data = normalizeData(bundledData, bundledLoans);

createApp(App, { data }).mount("#app");
