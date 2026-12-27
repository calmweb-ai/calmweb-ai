// Checks that the extension's JavaScript model gives the same answers as Python.
// Run: node parity_test.mjs
import fs from 'node:fs';

const extension = new URL('../extension/', import.meta.url);
globalThis.CalmWeb = {};
globalThis.chrome = { runtime: { getURL: (path) => new URL(path, extension) } };
globalThis.fetch = async (url) => ({ json: async () => JSON.parse(fs.readFileSync(url, 'utf8')) });
await import(new URL('content/ai-model.js', extension));
await globalThis.CalmWeb.loadModel();

const { text, proba } = JSON.parse(fs.readFileSync(new URL('results/parity.json', import.meta.url), 'utf8'));
let maxDiff = 0;
let same = 0;
text.forEach((t, i) => {
  const p = globalThis.CalmWeb.promoScore(t);
  maxDiff = Math.max(maxDiff, Math.abs(p - proba[i]));
  if ((p >= 0.5) === (proba[i] >= 0.5)) same++;
});
console.log(`parity: ${text.length} texts, same decision ${same}/${text.length}, largest probability difference ${maxDiff.toFixed(5)}`);
if (same !== text.length || maxDiff > 0.01) process.exit(1);
