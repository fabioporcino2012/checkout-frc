// T46763 (CEO 24/12/2026): escada de pagamento (Pix · 3x com desconto · 6x com desconto · 10x). Rodar: node --test tests/
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const h = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = h.split("// ESCADA-INI")[1].split("// ESCADA-FIM")[0];
const f = new Function(src + "; return { ehEscada, textoExtraFora, notaSemEscolha, valorVistoEscada };")();
const semJuros = new Function(h.split("// SEMJUROS-INI")[1].split("// SEMJUROS-FIM")[0] + "; return semJurosPeloValor;")();
const full = new Function(h.split("// FULLOFERTA-INI")[1].split("// FULLOFERTA-FIM")[0] + "; return { fullValeNo };")();
const tanque = new Function(h.split("// TANQUEOFERTA-INI")[1].split("// TANQUEOFERTA-FIM")[0] + "; return { tanqueValeNo };")();
const free = new Function(h.split("// FREEOFERTA-INI")[1].split("// FREEOFERTA-FIM")[0] + "; return { freeValeNo };")();

const t3 = { id: "cartao_3x", moeda: "BRL", valor: 960, parcelas_max: 3, desconto_pct: 4, valor_sem_desconto: 1000, escada: { parcelas: 3, pct: 4 } };
const t6 = { id: "cartao_6x", moeda: "BRL", valor: 985, parcelas_max: 6, desconto_pct: 1.5, valor_sem_desconto: 1000, escada: { parcelas: 6, pct: 1.5 } };
const c10 = { id: "cartao", moeda: "BRL", valor: 1000, parcelas_max: 10 };
const pix = { id: "pix", moeda: "BRL", valor: 930.1, parcelas_max: 1, desconto_pct: 6.99, valor_sem_desconto: 1000 };

test("degrau da escada só com id e marca do motor", () => {
  assert.equal(f.ehEscada(t3), true);
  assert.equal(f.ehEscada(t6), true);
  assert.equal(f.ehEscada(c10), false);
  assert.equal(f.ehEscada({ id: "cartao_3x" }), false);
  assert.equal(f.ehEscada(null), false);
});
test("valor visto do degrau vai ao motor; outras formas não mudam", () => {
  assert.equal(f.valorVistoEscada(t3), 960);
  assert.equal(f.valorVistoEscada(t6), 985);
  assert.equal(f.valorVistoEscada(c10), null);
  assert.equal(f.valorVistoEscada(pix), null);
});
test("nota sem escolha fala do desconto da escada", () => {
  assert.equal(f.notaSemEscolha([pix, t3, t6, c10]), "Pix à vista ou cartão em menos parcelas: você paga menos. ");
  assert.equal(f.notaSemEscolha([pix, c10]), "No Pix à vista você paga menos. ");
  assert.equal(f.notaSemEscolha([{ id: "pix", valor: 1000 }, c10]), "Pix ou cartão: o valor é o mesmo. ");
  assert.equal(f.notaSemEscolha(null), "Pix ou cartão: o valor é o mesmo. ");
});
test("extras (Full, tanque, free time) não valem no degrau com desconto", () => {
  const of = { valor: 100 };
  assert.equal(full.fullValeNo(t3, of), false);
  assert.equal(tanque.tanqueValeNo(t6, of), false);
  assert.equal(free.freeValeNo(t3, of), false);
  assert.equal(full.fullValeNo(c10, of), true);
  assert.equal(full.fullValeNo(pix, of), true);
  assert.equal(f.textoExtraFora(t3), " · não vale no cartão com desconto");
  assert.equal(f.textoExtraFora({ id: "cartao_internacional", moeda: "USD" }), " · só no Pix ou no cartão em reais");
});
test("selo Sem juros vale nos degraus (total com desconto não passa do à vista)", () => {
  assert.equal(semJuros(t3, { valor: { moeda: "BRL", brl: 1000 } }), true);
  assert.equal(semJuros(t6, { valor: { moeda: "BRL", brl: 1000 } }), true);
  assert.equal(semJuros(c10, { valor: { moeda: "BRL", brl: 1000 } }), true);
  assert.equal(semJuros({ ...t3, valor: 1100 }, { valor: { moeda: "BRL", brl: 1000 } }), false);
});
test("a tela manda o valor do degrau e recarrega quando o motor diz que mudou", () => {
  assert.ok(h.includes("corpo.valor_visto = valorVistoEscada(escolhido)"));
  assert.ok(h.includes('d.erro === "oferta_mudou") { recarregarEscolha("O valor mudou. Confira antes de pagar."); return; }'));
  assert.ok(h.includes("textoExtraFora(escolhido)"));
});
