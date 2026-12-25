// T39394: Apple Pay e Google Pay pelo Pagar.me na página do checkout. Rodar: node --test tests/
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const h = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = h.split("// CARTEIRA-INI")[1].split("// CARTEIRA-FIM")[0];
const moeda = (v, m) => Number(v).toLocaleString(m === "USD" ? "en-US" : "pt-BR", { style: "currency", currency: m });
const f = new Function("moeda", src + "; return { parcelasCarteira, metodoGoogle, pedidoGoogle, pagadorGoogle, pedidoApple, pagadorApple, documentoCarteira };")(moeda);

const cart = {
  valor: 1234.56, parcelas_max: 10,
  google_pay: { ambiente: "TEST", gateway: "pagarme", gateway_merchant_id: "acc_TESTE12345678", merchant_id: null, merchant_nome: "Florida Rental Car", redes: ["VISA", "MASTERCARD"] },
  apple_pay: { merchant_id: "merchant.br.com.floridarentalcar.checkout", redes: ["visa", "masterCard"], nome: "Florida Rental Car" },
};

test("parcelas: mesmas do link, total sempre o mesmo valor, parcela arredondada para baixo", () => {
  const p = f.parcelasCarteira(cart);
  assert.equal(p.length, 10);
  assert.equal(p[0].n, 1);
  assert.match(p[0].rotulo, /^À vista: R\$\s?1\.234,56$/);
  assert.match(p[9].rotulo, /^10x de R\$\s?123,45 \(total R\$\s?1\.234,56\)$/);
  assert.equal(f.parcelasCarteira({ valor: 100, parcelas_max: 1 }).length, 1);
});

test("Google Pay: gateway pagarme com o acc_ da conta, valor final em reais, sem merchantId no TEST", () => {
  const r = f.pedidoGoogle(cart);
  assert.equal(r.apiVersion, 2);
  assert.deepEqual(r.allowedPaymentMethods[0].tokenizationSpecification, { type: "PAYMENT_GATEWAY", parameters: { gateway: "pagarme", gatewayMerchantId: "acc_TESTE12345678" } });
  assert.deepEqual(r.allowedPaymentMethods[0].parameters.allowedCardNetworks, ["VISA", "MASTERCARD"]);
  assert.deepEqual(r.transactionInfo, { totalPriceStatus: "FINAL", totalPrice: "1234.56", currencyCode: "BRL", countryCode: "BR" });
  assert.equal(r.merchantInfo.merchantId, undefined);
  assert.equal(f.pedidoGoogle({ ...cart, google_pay: { ...cart.google_pay, merchant_id: "BCR2DN4TEXEMPLO1" } }).merchantInfo.merchantId, "BCR2DN4TEXEMPLO1");
});

test("Google Pay: contato do cliente vem do Google (nome, e-mail, telefone, endereço)", () => {
  const p = f.pagadorGoogle({ email: "c@x.com", paymentMethodData: { info: { billingAddress: { name: "Cliente", phoneNumber: "+55 11 98888-7777", countryCode: "BR", administrativeArea: "SP", locality: "São Paulo", postalCode: "01001-000", address1: "Praça da Sé", address2: "1", address3: "" } } } });
  assert.deepEqual(p, { nome: "Cliente", email: "c@x.com", telefone: "+55 11 98888-7777", endereco: { pais: "BR", estado: "SP", cidade: "São Paulo", cep: "01001-000", linha1: "Praça da Sé", linha2: "1" } });
  assert.deepEqual(f.pagadorGoogle({}), { nome: null, email: null, telefone: null, endereco: null });
});

test("Apple Pay: Brasil/BRL, redes do link, valor final e contatos pedidos", () => {
  const r = f.pedidoApple(cart);
  assert.equal(r.countryCode, "BR"); assert.equal(r.currencyCode, "BRL");
  assert.deepEqual(r.supportedNetworks, ["visa", "masterCard"]);
  assert.deepEqual(r.total, { label: "Florida Rental Car", amount: "1234.56", type: "final" });
  assert.deepEqual(r.merchantCapabilities, ["supports3DS"]);
});

test("Apple Pay: contato do cliente vem da Apple", () => {
  const p = f.pagadorApple({ billingContact: { givenName: "Ana", familyName: "Souza", addressLines: ["Rua A, 10", "Apto 2"], locality: "Rio", administrativeArea: "RJ", postalCode: "20000-000", countryCode: "BR" }, shippingContact: { emailAddress: "a@x.com", phoneNumber: "21999998888" } });
  assert.deepEqual(p, { nome: "Ana Souza", email: "a@x.com", telefone: "21999998888", endereco: { pais: "BR", estado: "RJ", cidade: "Rio", cep: "20000-000", linha1: "Rua A, 10", linha2: "Apto 2" } });
});

test("Apple Pay: país por extenso ou CEP brasileiro sem código do país (T50906)", () => {
  const c = { addressLines: ["Rua A, 10"], locality: "Rio", administrativeArea: "RJ", postalCode: "20000-000" };
  assert.equal(f.pagadorApple({ billingContact: { ...c, country: "Brasil", countryCode: "" } }).endereco.pais, "BR");
  assert.equal(f.pagadorApple({ billingContact: c }).endereco.pais, "BR");
  assert.equal(f.pagadorApple({ billingContact: { ...c, country: "Portugal" } }).endereco, null);
});

test("a página só libera o Google Pay na CSP e só monta botão com a resposta do motor", () => {
  assert.ok(h.includes("script-src 'unsafe-inline' https://pay.google.com;"));
  assert.ok(h.includes("frame-src https://pay.google.com;"));
  assert.ok(h.includes('id="carteiras"') && h.includes('class="carteiras esconde"'));
  assert.ok(h.includes("montarCarteiras(x);"));
  assert.ok(h.includes('acao: "carteira"') && h.includes('acao: "apple_sessao"'));
});

test("documento do titular: CPF com dígito certo ou passaporte; o resto não abre a carteira", () => {
  assert.equal(f.documentoCarteira("529.982.247-25"), "52998224725");
  assert.equal(f.documentoCarteira("ab123456"), "AB123456");
  for (const v of ["", "529.982.247-24", "111.111.111-11", "12345", "abcdefgh"]) assert.equal(f.documentoCarteira(v), null);
});
