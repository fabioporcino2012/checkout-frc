// T41577: Seguro Full com desconto somado ao mesmo pagamento (teste 30% × 50%). Rodar: node --test tests/
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const h = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = h.split("// FULLOFERTA-INI")[1].split("// FULLOFERTA-FIM")[0];
const f = new Function(src + "; return { ofertaFullDaTela, fullValeNo, valorComFull, tituloFull };")();
const x = (o, moeda = "BRL") => ({ valor: { moeda, brl: 5070.48 }, oferta_full: o });
const B = { pct: 50, valor: 499, valor_cheio: 997.95, moeda: "BRL" };

test("oferta válida do motor vira a caixa (30% e 50%)", () => {
  assert.deepEqual(f.ofertaFullDaTela(x(B)), { pct: 50, valor: 499, valor_cheio: 997.95 });
  assert.deepEqual(f.ofertaFullDaTela(x({ pct: 30, valor: 698.55, valor_cheio: 997.95, moeda: "BRL" })), { pct: 30, valor: 698.55, valor_cheio: 997.95 });
  assert.equal(f.tituloFull({ pct: 50 }), "Adicionar Seguro Full com 50% de desconto");
  assert.equal(f.tituloFull({ pct: 30 }), "Adicionar Seguro Full com 30% de desconto");
});
test("sem oferta, link em dólar ou números estranhos: sem caixa", () => {
  assert.equal(f.ofertaFullDaTela(x(null)), null);
  assert.equal(f.ofertaFullDaTela(x(B, "USD")), null);
  assert.equal(f.ofertaFullDaTela(x({ ...B, moeda: "USD" })), null);
  assert.equal(f.ofertaFullDaTela(x({ ...B, pct: 90 })), null);
  assert.equal(f.ofertaFullDaTela(x({ ...B, valor: 0 })), null);
  assert.equal(f.ofertaFullDaTela(x({ ...B, valor_cheio: 400 })), null);
  assert.equal(f.ofertaFullDaTela(x({ ...B, valor: "abc" })), null);
  assert.equal(f.ofertaFullDaTela(null), null);
});
test("total da forma = forma + Full, só marcado e só em reais", () => {
  const of = f.ofertaFullDaTela(x(B));
  assert.equal(f.valorComFull({ id: "cartao", moeda: "BRL", valor: 5070.48 }, of, true), 5569.48);
  assert.equal(f.valorComFull({ id: "pix", moeda: "BRL", valor: 4639.49 }, of, true), 5138.49);
  assert.equal(f.valorComFull({ id: "cartao", moeda: "BRL", valor: 5070.48 }, of, false), 5070.48);
  assert.equal(f.valorComFull({ id: "cartao_internacional", moeda: "USD", valor: 1016.13 }, of, true), 1016.13);
  assert.equal(f.valorComFull({ id: "cartao", moeda: "BRL", valor: 5070.48 }, null, true), 5070.48);
  assert.equal(f.fullValeNo({ moeda: "USD" }, of), false);
});
test("a tela: caixa desmarcada por padrão, envia com_full + valor_visto e registra o marcou", () => {
  assert.ok(h.includes('<input type="checkbox" id="full-check"'));
  assert.ok(!/id="full-check"[^>]*checked/.test(h));
  assert.ok(h.includes("corpo.com_full = true; corpo.valor_visto = valorComFull(escolhido, fullOf, true)"));
  assert.ok(h.includes('acao: "oferta_full", c: codigo, marcado: true'));
  assert.ok(h.includes('d.erro === "oferta_mudou"'));
  assert.ok(h.includes('id="full-oferta"') && h.includes("Não cobre:"));
  assert.ok(h.includes('cw.classList.toggle("oculta-full", !!((fullMarcado && fullOf) || (tanqueMarcado && tanqueOf)))'), "carteira some com o Full marcado");
});
