// T22380: selo "Sem juros" decidido pelo valor, não pelo texto. Rodar: node --test tests/
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const h = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = h.split("// SEMJUROS-INI")[1].split("// SEMJUROS-FIM")[0];
const semJurosPeloValor = new Function(src + "; return semJurosPeloValor;")();
const x = { valor: { moeda: "BRL", brl: 6000 } };
const c = (o) => ({ id: "cartao", parcelas_max: 6, valor: 6000, ...o });
test("parcela × n igual ao à vista: selo", () => { assert.equal(semJurosPeloValor(c({ valor_parcela: 1000 }), x), true); });
test("total do cartão igual ao à vista: selo", () => { assert.equal(semJurosPeloValor(c(), x), true); });
test("acréscimo de 3% mesmo com texto 'sem juros': sem selo", () => {
  assert.equal(semJurosPeloValor(c({ valor: 6180, detalhe: "Em até 6x sem juros" }), x), false);
  assert.equal(semJurosPeloValor(c({ valor_parcela: 1030, detalhe: "Até 6x com acréscimo de 3%" }), x), false);
});
test("texto 'com juros' mas valor igual: selo (vale o valor)", () => { assert.equal(semJurosPeloValor(c({ detalhe: "Parcelamento com juros" }), x), true); });
test("à vista, Pix ou sem valor: sem selo", () => {
  assert.equal(semJurosPeloValor(c({ parcelas_max: 1 }), x), false);
  assert.equal(semJurosPeloValor({ id: "pix", parcelas_max: 6, valor: 6000 }, x), false);
  assert.equal(semJurosPeloValor(c({ valor: null }), x), false);
});
