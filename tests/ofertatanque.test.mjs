// T41689: Tanque cheio a preço cheio somado ao mesmo pagamento. Rodar: node --test tests/
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const h = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = h.split("// TANQUEOFERTA-INI")[1].split("// TANQUEOFERTA-FIM")[0];
const f = new Function(src + "; return { ofertaTanqueDaTela, tanqueValeNo, tituloTanque, valorComExtras };")();
const x = (o, moeda = "BRL") => ({ valor: { moeda, brl: 5070.48 }, oferta_tanque: o });
const T = { valor: 598.8, preco_usd: 120, moeda: "BRL" };

test("oferta válida do motor vira a caixa, sem desconto", () => {
  assert.deepEqual(f.ofertaTanqueDaTela(x(T)), { valor: 598.8, preco_usd: 120 });
  assert.equal(f.tituloTanque({ valor: 598.8 }), "Adicionar tanque cheio (598,8 reais)");
});
test("falha aberta: sem oferta, link em dólar, números estranhos ou lixo = sem caixa e sem erro", () => {
  for (const o of [null, undefined, "x", 5, [], {}, { ...T, moeda: "USD" }, { ...T, valor: 0 }, { ...T, valor: "abc" }, { ...T, preco_usd: 5 }, { ...T, preco_usd: 900 }]) {
    assert.equal(f.ofertaTanqueDaTela(x(o)), null);
  }
  assert.equal(f.ofertaTanqueDaTela(x(T, "USD")), null);
  assert.equal(f.ofertaTanqueDaTela(null), null);
  assert.equal(f.ofertaTanqueDaTela(undefined), null);
});
test("total = forma + extras marcados, só em reais", () => {
  const fo = { pct: 50, valor: 499, valor_cheio: 997.95 }, to = f.ofertaTanqueDaTela(x(T));
  const cartao = { id: "cartao", moeda: "BRL", valor: 5070.48 };
  assert.equal(f.valorComExtras(cartao, fo, false, to, true), 5669.28);
  assert.equal(f.valorComExtras(cartao, fo, true, to, true), 6168.28);
  assert.equal(f.valorComExtras(cartao, fo, true, to, false), 5569.48);
  assert.equal(f.valorComExtras(cartao, fo, false, to, false), 5070.48);
  assert.equal(f.valorComExtras(cartao, null, true, null, true), 5070.48);
  assert.equal(f.valorComExtras({ id: "cartao_internacional", moeda: "USD", valor: 1016.13 }, fo, true, to, true), 1016.13);
  assert.equal(f.tanqueValeNo({ moeda: "USD" }, to), false);
});
test("a tela: caixa desmarcada por padrão, envia com_tanque + valor_visto, registra o marcou, esconde a carteira", () => {
  assert.ok(h.includes('<input type="checkbox" id="tanque-check"'));
  assert.ok(!/id="tanque-check"[^>]*checked/.test(h));
  assert.ok(h.includes("corpo.com_tanque = true; corpo.valor_visto = valorComExtras(escolhido, fullOf, comFull, tanqueOf, true)"));
  assert.ok(h.includes('acao: "oferta_tanque", c: codigo, marcado: true'));
  assert.ok(h.includes('(tanqueMarcado && tanqueOf)'), "Apple/Google Pay somem com a caixa marcada");
  assert.ok(h.includes("catch (e) { tanqueOf = null; tanqueMarcado = false;"), "erro ao pintar = caixa some, tela segue");
  assert.ok(h.includes("try { tanqueOf = tanqueFalhas >= 2 ? null : ofertaTanqueDaTela(x); } catch (e) { tanqueOf = null; }"));
});
