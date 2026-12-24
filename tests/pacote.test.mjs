// T45837: link do pacote (?pacote=1 ou link marcado pelo robô) abre com Full, Tanque e Free time marcados, só na 1ª vez.
// O motor decide se o pacote vale (chave cobranca_pacote_viagem_tranquila); a página só marca o que tem oferta na tela. Rodar: node --test tests/
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const h = readFileSync(new URL("../index.html", import.meta.url), "utf8");
test("pacote=1 lido da URL e enviado ao motor nas duas consultas", () => {
  assert.match(h, /var pedePacote = qs\.get\("pacote"\) === "1", pacoteAplicado = false, pacoteAtivo = false;/);
  assert.equal((h.match(/acao: "consultar", c: codigo, pacote: pedePacote/g) || []).length, 2);
});
test("aplicado uma única vez, só quando o motor confirma e só com oferta presente", () => {
  assert.match(h, /if \(!pacoteAplicado && pacoteDaTela\(x\)\) \{\s*pacoteAplicado = true;/);
  assert.match(h, /var pm = marcarPacote\(fullOf, tanqueOf, freeOf\);/);
});
