// T27457: linha "Desconto no Pix: X% (é a taxa do cartão que você não paga)". Rodar: node --test tests/
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const h = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = h.split("// PIXTAXA-INI")[1].split("// PIXTAXA-FIM")[0];
const linhaDescontoPix = new Function(src + "; return linhaDescontoPix;")();
test("Pix com desconto: frase com o % do motor e vírgula", () => {
  assert.equal(linhaDescontoPix({ id: "pix", desconto_pct: 8.5 }), "Desconto no Pix: 8,5% (é a taxa do cartão que você não paga)");
  assert.equal(linhaDescontoPix({ id: "pix", desconto_pct: 5 }), "Desconto no Pix: 5% (é a taxa do cartão que você não paga)");
});
test("sem desconto, cartão ou nada: sem linha", () => {
  assert.equal(linhaDescontoPix({ id: "pix" }), "");
  assert.equal(linhaDescontoPix({ id: "pix", desconto_pct: 0 }), "");
  assert.equal(linhaDescontoPix({ id: "cartao", desconto_pct: 8.5 }), "");
  assert.equal(linhaDescontoPix(null), "");
});
test("a tela põe a linha no item do Pix e na nota", () => {
  assert.ok(h.includes('px.className = "pix-taxa"'));
  assert.ok(h.includes("linhaDescontoPix(m) + \". \""));
});
