// T45837: Free time somado ao mesmo pagamento + Pacote Viagem Tranquila (extras já marcados). Rodar: node --test tests/
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const h = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = h.split("// FREEOFERTA-INI")[1].split("// FREEOFERTA-FIM")[0];
const f = new Function(src + "; return { ofertaFreeDaTela, freeValeNo, tituloFree, comFreeSomado, pacoteDaTela, marcarPacote };")();
const x = (o, moeda = "BRL", pacote) => ({ valor: { moeda, brl: 5070.48 }, oferta_free: o, pacote });
const F = { pct: 30, valor: 59.35, valor_cheio: 84.79, moeda: "BRL" };

test("oferta válida do motor vira a caixa com o desconto da devolução", () => {
  assert.deepEqual(f.ofertaFreeDaTela(x(F)), { pct: 30, valor: 59.35, valor_cheio: 84.79 });
  assert.equal(f.tituloFree({ pct: 30 }), "Adicionar free time com 30% de desconto");
  assert.equal(f.tituloFree({ pct: 0 }), "Adicionar free time");
});
test("falha aberta: sem oferta, dólar, números estranhos ou lixo = sem caixa e sem erro", () => {
  for (const o of [null, undefined, "x", 5, [], {}, { ...F, moeda: "USD" }, { ...F, valor: 0 }, { ...F, valor: "abc" }, { ...F, pct: 90 },
    { ...F, pct: -1 }, { ...F, valor_cheio: 10 }, { ...F, valor: 5000, valor_cheio: 5000 }]) {
    assert.equal(f.ofertaFreeDaTela(x(o)), null);
  }
  assert.equal(f.ofertaFreeDaTela(x(F, "USD")), null);
  assert.equal(f.ofertaFreeDaTela(null), null);
});
test("total soma o free time só marcado e em reais", () => {
  const fr = f.ofertaFreeDaTela(x(F));
  assert.equal(f.comFreeSomado(5070.48, { moeda: "BRL" }, fr, true), 5129.83);
  assert.equal(f.comFreeSomado(5070.48, { moeda: "BRL" }, fr, false), 5070.48);
  assert.equal(f.comFreeSomado(1016.13, { moeda: "USD" }, fr, true), 1016.13);
  assert.equal(f.comFreeSomado(5070.48, { moeda: "BRL" }, null, true), 5070.48);
  assert.equal(f.freeValeNo({ moeda: "USD" }, fr), false);
});
test("pacote: só com {ativo:true} do motor; marca só o que tem oferta", () => {
  assert.equal(f.pacoteDaTela(x(F, "BRL", { ativo: true })), true);
  for (const p of [undefined, null, true, "sim", { ativo: "true" }, { ativo: false }, []]) assert.equal(f.pacoteDaTela(x(F, "BRL", p)), false);
  assert.deepEqual(f.marcarPacote({ valor: 1 }, null, { valor: 2 }), { full: true, tanque: false, free: true });
  assert.deepEqual(f.marcarPacote(null, null, null), { full: false, tanque: false, free: false });
});
test("a tela: caixa desmarcada no HTML, pacote marca 1 vez, envia com_free + valor_visto + pacote, esconde a carteira, falha aberta", () => {
  assert.ok(h.includes('<input type="checkbox" id="free-check"'));
  assert.ok(!/id="free-check"[^>]*checked/.test(h));
  assert.ok(h.includes('id="pacote-faixa"') && h.includes('class="pacote-faixa esconde"'));
  assert.ok(h.includes("if (!pacoteAplicado && pacoteDaTela(x)) {"), "o pacote marca só na 1ª tela");
  assert.ok(h.includes('var pedePacote = qs.get("pacote") === "1"'));
  assert.ok(h.includes('api({ acao: "consultar", c: codigo, pacote: pedePacote })'));
  assert.ok(h.includes("corpo.com_free = true; corpo.valor_visto = comFreeSomado(valorComExtras(escolhido, fullOf, comFull, tanqueOf, comTanque), escolhido, freeOf, true)"));
  assert.ok(h.includes("if (pacoteAtivo) corpo.pacote = true;"));
  assert.ok(h.includes('acao: "oferta_free", c: codigo, marcado: true'));
  assert.ok(h.includes('if (cw && freeMarcado && freeOf) cw.classList.add("oculta-full");'));
  assert.ok(h.includes("catch (e) { freeOf = null; freeMarcado = false;"), "erro ao pintar = caixa some, tela segue");
  assert.ok(h.includes("try { freeOf = freeFalhas >= 2 ? null : ofertaFreeDaTela(x); } catch (e) { freeOf = null; }"));
  assert.ok(h.includes("freeFalhas = 2; freeOf = null; freeMarcado = false; pintarFull();"), "não deu para incluir = paga sem ele");
});
