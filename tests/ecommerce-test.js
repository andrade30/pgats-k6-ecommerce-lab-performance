import { sleep, check, fail } from "k6";
import { SharedArray } from "k6/data";
import realizarLogin from "../helpers/requests/login.js";
import cadastrarUsuario from "../helpers/requests/postRegister.js";
import cadastrarProduto from "../helpers/requests/postProducts.js";
import listarCategorias from "../helpers/requests/getCategories.js";
import criarMetricas from "../helpers/utils/metricas.js";
import {
  gerarEmailUnico,
  gerarNomeUnico,
  numeroAleatorio,
  itemAleatorio,
} from "../helpers/utils/geradorDeDados.js";

const emailAdmin = __ENV.ADMIN_EMAIL || "admin@ecommerce.local";
const senhaAdmin = __ENV.ADMIN_PASSWORD || "123456";

// Variáveis de Carga
const modelo = (__ENV.MODELO || "fechado").toLocaleLowerCase();
const vusMax = Number(__ENV.VUS_MAX || 10);
const taxa = Number(__ENV.TAXA || 5);
const duracaoRampup = __ENV.DURACAO_RAMPUP || '30s';
const duracaoCarga = __ENV.DURACAO_CARGA || '1m';
const duracaoRampdown = __ENV.DURACAO_RAMPDOWN || "30s";

const usuarios = new SharedArray("usuarios", () =>
  JSON.parse(open("../fixtures/massaDeUsuarios.json")),
);
const produtos = new SharedArray("produtos", () =>
  JSON.parse(open("../fixtures/massaDeProdutos.json")),
);

const postRegister = criarMetricas("post_register");
const postProducts = criarMetricas("post_products");

const modeloFechado = {
  executor: "ramping-vus",
  startVUs: 0,
  stages: [
    { duration: duracaoRampup, target: vusMax },
    { duration: duracaoCarga, target: vusMax},
    { duration: duracaoRampdown, target: 0 },
  ],
  gracefulRampDown: "30s"
}

const modeloAberto = {
  executor: "ramping-arrival-rate",
  startRate: 0,
  timeUnit: "1s",
  preAllocatedVUs: taxa * 3,
  maxVUs: taxa * 6,
  stages: [
    { duration: duracaoRampup, target: taxa },
    { duration: duracaoCarga, target: taxa },
    { duration: duracaoRampdown, target: 0}
  ]
}

const thresholds = {
  http_req_failed: [
    "rate<0.01",
    { threshold: "rate<0.10", abortOnFail: true, delayAbortEval: "20s"},
  ],
  http_req_duration: ["p(95)<1000", "p(99)<1500"],
  checks: ["rate>0.99"],

  // métricas customizadas
  post_register_duration: ["p(95)<1500"],
  post_register_failed: ["rate<0.01"],
  post_products_duration: ["p(95)<900", "avg<500"],
  post_products_failed: ["rate<0.01"],
  post_products_reqs: ["count>0"],
}

if (modelo === "aberto") {
  thresholds.dropped_iterations = ["count<20"];
}

export const options = {
  scenarios: {
    cadastro_produtos: modelo === "aberto" ? modeloAberto : modeloFechado,
  },
  thresholds: thresholds,
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
};

export function setup() {
  const reslogin = realizarLogin(emailAdmin, senhaAdmin);
  check(reslogin, {
    "/post login - O status deve ser 200": (r) => r.status === 200,
  });
  if (reslogin.status !== 200) {
    throw new Error(
      `Setup: falha no login do admin (${emailAdmin}). A API está disponível?`,
    );
  }
  const token = reslogin.json("token");

  const resCategorias = listarCategorias();
  check(resCategorias, {
    "/get categories (setup) - O status deve ser 200": (r) => r.status === 200,
  });
  if (resCategorias.status !== 200) {
    throw new Error("Setup: falha ao listar categorias");
  }
  const corpo = resCategorias.json();
  const lista = Array.isArray(corpo) ? corpo : corpo.items;
  const categoriaIds = lista.map((c) => c.id);
  if (categoriaIds.length === 0) {
    fail("Setup: nenhuma categoria encontrada em GET /categories");
  }

  const produto = {
    name: `Produto Teste de Carga ${Date.now()}`,
    description: 'Produto criado no setup para o teste de carga',
    categoryId: categoriaIds[0],
    price: 99.9,
    stock: 1000000,
  }

  const resProduto = cadastrarProduto(
    produto.name,
    produto.description,
    produto.categoryId,
    produto.price,
    produto.stock,
    token,
  )
  check(resProduto, {
    '/post products (setup) - O status deve ser 200 ou 201': (r) => r.status === 200 || r.status === 201,
  })
  if (resProduto.status !== 200 && resProduto.status !== 201) {
    fail(
      `Não foi possível criar o produto. status=${resProduto.status}` +
      ` | enviado=${JSON.stringify(produto)} | resposta=${resProduto.body}`,
    )
  }

  const produtoId = resProduto.json('id')
  if (!produtoId) {
    fail(`O produto foi criado, mas a resposta não trouxe o id: ${resProduto.body}`)
  }

  return { token, categoriaIds, produtoId };
}

export default function (data) {
  const usuario = itemAleatorio(usuarios);
  const email = gerarEmailUnico(usuario.nome);

  const resRegister = cadastrarUsuario(usuario.nome, email, usuario.senha);
  check(resRegister, {
    "/post register - O status deve ser 201": (r) => r.status === 201,
  });
  sleep(1);
  postRegister.registrar(resRegister)

  const base = itemAleatorio(produtos)
  const nome = gerarNomeUnico(base.nome)
  const categoriaId = itemAleatorio(data.categoriaIds)
  const preco = numeroAleatorio(1000, 500000) / 100
  const estoque = numeroAleatorio(10, 500)

  const resProduto = cadastrarProduto(nome, base.descricao, categoriaId, preco, estoque, data.token)

  check(resProduto, {
    '/post products - O status deve ser 201': (r) => r.status === 201,
  })
  sleep(1)
  postProducts.registrar(resProduto)
}
