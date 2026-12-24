// T45837: link do pacote (?pacote=1) abre com Full e Tanque marcados, só na 1ª vez. Rodar: node --test tests/
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const h = readFileSync(new URL("../index.html", import.meta.url), "utf8");
test("pacote=1 lido da URL e aplicado uma única vez, só com oferta presente", () => {
  assert.match(h, /var pacote = qs\.get\("pacote"\) === "1", pacoteAplicado = false;/);
  assert.match(h, /if \(pacote && !pacoteAplicado\) \{ pacoteAplicado = true; fullMarcado = !!fullOf; tanqueMarcado = !!tanqueOf; \}/);
});
