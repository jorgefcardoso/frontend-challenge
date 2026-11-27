// Uso: node scripts/lighthouse.mjs [URL_BASE]
// Requer: npm i -D lighthouse chrome-launcher   (Chrome instalado na máquina)
import fs from "node:fs";
import path from "node:path";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import * as chromeLauncher from "chrome-launcher";

const BASE = (process.argv[2] ?? "https://frontend-challenge-silk-eight.vercel.app").replace(/\/$/, "");
const OUT = path.resolve("docs/lighthouse");
const RUNS = 3;

const pages = [
  { name: "home", path: "/" },
  { name: "detalhe-nft", path: "/nft/emerald-ape-042" },
];
const profiles = [
  { name: "mobile", config: undefined },
  { name: "desktop", config: desktopConfig },
];

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

async function runOnce(url, config) {
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new", "--no-sandbox"] });
  try {
    const result = await lighthouse(
      url,
      { port: chrome.port, output: ["json", "html"], logLevel: "error" },
      config,
    );
    return result;
  } finally {
    await chrome.kill();
  }
}

fs.mkdirSync(OUT, { recursive: true });
const summary = [];

for (const page of pages) {
  for (const profile of profiles) {
    const scores = { performance: [], accessibility: [], "best-practices": [], seo: [] };
    const metrics = { lcp: [], cls: [], tbt: [] };

    for (let run = 1; run <= RUNS; run++) {
      const url = `${BASE}${page.path}`;
      console.log(`[${page.name} | ${profile.name}] execução ${run}/${RUNS} -> ${url}`);
      const { lhr, report } = await runOnce(url, profile.config);
      const base = `${page.name}-${profile.name}-run${run}`;
      fs.writeFileSync(path.join(OUT, `${base}.json`), report[0]);
      fs.writeFileSync(path.join(OUT, `${base}.html`), report[1]);

      for (const key of Object.keys(scores)) scores[key].push(Math.round((lhr.categories[key]?.score ?? 0) * 100));
      metrics.lcp.push(lhr.audits["largest-contentful-paint"].numericValue);
      metrics.cls.push(lhr.audits["cumulative-layout-shift"].numericValue);
      metrics.tbt.push(lhr.audits["total-blocking-time"].numericValue);
    }

    summary.push({
      page: page.name,
      profile: profile.name,
      performance: median(scores.performance),
      accessibility: median(scores.accessibility),
      bestPractices: median(scores["best-practices"]),
      seo: median(scores.seo),
      lcp: median(metrics.lcp),
      cls: median(metrics.cls),
      tbt: median(metrics.tbt),
    });
  }
}

const rows = summary
  .map(
    (s) =>
      `| ${s.page} | ${s.profile} | ${s.performance} | ${s.accessibility} | ${s.bestPractices} | ${s.seo} | ${(s.lcp / 1000).toFixed(2)} s | ${s.cls.toFixed(3)} | ${Math.round(s.tbt)} ms |`,
  )
  .join("\n");

const md = `# Lighthouse — medianas de ${RUNS} execuções

URL base: ${BASE}
Data: ${new Date().toISOString().slice(0, 10)}

| Página | Perfil | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS | TBT |
|---|---|---:|---:|---:|---:|---:|---:|---:|
${rows}

Metas do desafio: Performance ≥ 90, Acessibilidade ≥ 95, Boas práticas ≥ 95, SEO ≥ 90.
Os relatórios completos (HTML e JSON) de cada execução estão nesta pasta.
`;
fs.writeFileSync(path.join(OUT, "RESUMO.md"), md);
console.log("\nPronto. Veja docs/lighthouse/RESUMO.md");
