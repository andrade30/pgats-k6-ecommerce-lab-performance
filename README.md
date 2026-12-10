# API do Laboratório de Desempenho de Comércio Eletrônico

Este projeto contém um teste de performance de API feito com [k6](https://grafana.com/docs/k6/). O cenário cadastra usuários e produtos, consulta categorias e usa autenticação para as operações que exigem acesso administrativo.

## Objetivo

Avaliar o desempenho da API de e-commerce por meio de testes de carga com os modelos fechado e aberto. O laboratório tem como finalidade medir o tempo de resposta, a taxa de falhas, a quantidade de requisições e a capacidade de atender ao número previsto de usuários ou iterações.

## Estrutura

```text
PGATS-ECOMMERCE-LAB-API/
├── fixtures/
│   ├── massaDeProdutos.json       # Massa de dados para cadastros de produtos
│   └── massaDeUsuarios.json       # Massa de dados para cadastros de usuários
├── helpers/
│   ├── requests/
│   │   ├── getCategories.js       # Consulta das categorias da API
│   │   ├── login.js               # Autenticação administrativa
│   │   ├── postProducts.js        # Cadastro de produtos
│   │   └── postRegister.js        # Cadastro de usuários
│   └── utils/
│       ├── geradorDeDados.js      # Geração de dados dinâmicos
│       └── metricas.js            # Definição e registro de métricas
├── reports/
│   └── ecommerce-report.html      # Relatório gerado pelos testes
├── tests/
│   └── ecommerce-test.js          # Configuração e execução dos cenários
└── README.md                       # Documentação do laboratório
```

## Pré-requisitos e execução

- [k6 instalado](https://grafana.com/docs/k6/latest/set-up/install-k6/)
- API de e-commerce em execução e acessível
- Credenciais administrativas válidas para cadastrar produtos

Na raiz do projeto, execute no PowerShell:

```powershell
k6 run -e BASE_URL=http://localhost:3000 -e ADMIN_EMAIL=admin@ecommerce.local -e ADMIN_PASSWORD=123456 tests/ecommerce-test.js
```

O teste usa valores padrão para as variáveis não informadas. Para selecionar o modelo aberto:

```powershell
k6 run -e MODELO=aberto -e TAXA=5 -e DURACAO_RAMPUP=30s -e DURACAO_CARGA=1m -e DURACAO_RAMPDOWN=30s tests/ecommerce-test.js
```

## Conceitos aplicados

### Ramp-up e ramp-down (stages)

Os dois cenários usam `stages` para variar gradualmente a carga. O ramp-up aumenta os usuários virtuais ou a taxa de chegada até o alvo; o estágio de carga mantém esse alvo pelo período configurado; e o ramp-down reduz a carga até zero. As durações são configuráveis por `DURACAO_RAMPUP`, `DURACAO_CARGA` e `DURACAO_RAMPDOWN`.

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 48–54 (modelo fechado) e 59–68 (modelo aberto).

### Think time (`sleep`)

O `sleep(1)` após cada cadastro simula o intervalo de reflexão de um usuário entre ações. Cada iteração espera um segundo depois do cadastro de usuário e mais um segundo depois do cadastro de produto.

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 174 e 190.

### Checks

As chamadas a `check()` verificam as respostas sem interromper automaticamente a execução. O teste valida o status do login e da consulta de categorias no `setup`, e espera status `201` nos cadastros feitos durante as iterações. Uma verificação aprovada ou reprovada também alimenta a métrica `checks`, sujeita ao threshold descrito abaixo.

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 106–108 e 117–119 (login e categorias no `setup`), 147–149 (produto no `setup`), 171–173 (cadastro de usuário) e 187–189 (cadastro de produto).

### Thresholds

Thresholds são critérios de aprovação do teste aplicados às métricas. Neste projeto, eles limitam a taxa de falhas HTTP, o tempo de resposta global e dos cadastros, a taxa de checks reprovados e a quantidade de requisições de cadastro de produtos. No modelo aberto, também é limitado o número de iterações descartadas (`dropped_iterations`). Um dos limites de falhas HTTP pode abortar a execução caso seja ultrapassado após o período de avaliação configurado.

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 74–89 (limites principais) e 90–92 (limite condicional para iterações descartadas no modelo aberto).

### Geração dinâmica de dados para cadastros

O helper `geradorDeDados.js` combina o identificador do VU, a iteração, o horário atual e um número aleatório para formar sufixos. Eles são usados para criar emails de usuários e nomes de produtos que não se repetem normalmente durante o teste. O mesmo helper escolhe valores aleatórios para categoria, preço e estoque. A unicidade é destinada a evitar duplicidades no conjunto do teste; não é uma garantia criptográfica ou global entre execuções.

**Onde foi aplicado:** `helpers/utils/geradorDeDados.js`, linhas 3–18 (sufixo, email e nome únicos) e 20–25 (valores e itens aleatórios); chamadas no teste em `tests/ecommerce-test.js`, linhas 167–168 e 179–183.

### Reaproveitamento de dados de outra request

O `setup()` faz login com a conta administrativa, extrai o token da resposta e o retorna junto com os IDs das categorias e do produto criado no preparo. O k6 entrega esse objeto como `data` à função principal. Cada VU reaproveita `data.token` no cabeçalho `Authorization: Bearer ...` ao cadastrar produtos e seleciona uma categoria de `data.categoriaIds`.

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 114 e 162 (leitura e retorno do token e IDs), e 181 e 185 (uso durante as iterações); `helpers/requests/postProducts.js`, linhas 5–19 (envio do token no cabeçalho de autorização).

### Variáveis de ambiente

As configurações podem ser passadas com `k6 run -e NOME=valor`. O teste reconhece:

| Variável | Finalidade | Padrão |
| --- | --- | --- |
| `BASE_URL` | URL base da API usada pelos helpers de request | `http://localhost:3000` |
| `ADMIN_EMAIL` | Email da conta administrativa | `admin@ecommerce.local` |
| `ADMIN_PASSWORD` | Senha da conta administrativa | `123456` |
| `MODELO` | Modelo de carga: `fechado` ou `aberto` | `fechado` |
| `VUS_MAX` | Máximo de VUs no modelo fechado | `10` |
| `TAXA` | Taxa-alvo de iterações por segundo no modelo aberto | `5` |
| `DURACAO_RAMPUP` | Duração do ramp-up | `30s` |
| `DURACAO_CARGA` | Duração do estágio na taxa/alvo | `1m` |
| `DURACAO_RAMPDOWN` | Duração do ramp-down | `30s` |

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 18–27 (credenciais e parâmetros de carga); `helpers/requests/login.js`, `postRegister.js`, `postProducts.js` e `getCategories.js`, linha 3 de cada arquivo (URL base da API).

### Massa de dados externa e SharedArray (Data Driven Test)

As massas em `fixtures/massaDeUsuarios.json` e `fixtures/massaDeProdutos.json` são carregadas com `open()` e armazenadas em `SharedArray`. Assim, todos os VUs podem consultar os dados sem manter cópias independentes da massa na memória. Em cada iteração, o teste escolhe aleatoriamente um usuário como base para nome e senha, e um produto como base para nome e descrição; os campos que precisam variar são gerados dinamicamente.

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 32–36 (leitura com `open()` e criação dos `SharedArray`) e 167 e 179 (seleção dos registros); dados em `fixtures/massaDeUsuarios.json` e `fixtures/massaDeProdutos.json`.

### Função `setup()`

O `setup()` é executado uma vez antes do início dos VUs. Ele autentica o administrador, verifica o login, consulta e valida as categorias, cria um produto com estoque alto para o preparo e retorna token e IDs necessários às iterações. Se alguma etapa essencial falha, o teste interrompe o início da carga com erro explícito.

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 104–162.

### Métricas customizadas

`helpers/utils/metricas.js` cria, para cada endpoint instrumentado, quatro métricas: duração (`Trend`), quantidade de requisições (`Counter`), taxa de falha (`Rate`) e tamanho do último corpo de resposta (`Gauge`). O teste registra essas métricas para os cadastros de usuário e produto e define thresholds para parte delas.

**Onde foi aplicado:** `helpers/utils/metricas.js`, linhas 1–22 (definição e registro das métricas); `tests/ecommerce-test.js`, linhas 41–42 (criação), 175 e 191 (registro das respostas) e 83–87 (thresholds correspondentes).

### Modelo fechado: carga baseada em usuários virtuais

Com `MODELO=fechado` (padrão), o executor `ramping-vus` controla a quantidade de VUs. O número de usuários cresce até `VUS_MAX`, permanece nesse nível durante `DURACAO_CARGA` e depois diminui. Cada VU inicia uma nova iteração após concluir a anterior e seus `sleep`s; portanto, o throughput resultante depende do tempo de resposta e do tempo de espera.

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 47–55 (executor e estágios do modelo fechado) e 95–98 (seleção do cenário conforme `MODELO`).

### Modelo aberto: carga baseada em throughput

Com `MODELO=aberto`, o executor `ramping-arrival-rate` tenta iniciar iterações na taxa definida por `TAXA`, medida por segundo (`timeUnit: "1s"`), independentemente do tempo de resposta das iterações anteriores. O teste pré-aloca VUs com base nessa taxa e permite alocação adicional até `maxVUs`. O threshold de `dropped_iterations` ajuda a identificar quando o k6 não conseguiu iniciar as iterações planejadas.

**Onde foi aplicado:** `tests/ecommerce-test.js`, linhas 57–69 (executor, taxa, VUs e estágios), 90–92 (threshold de iterações descartadas) e 95–98 (seleção do cenário).

### Modularização dos testes

O arquivo `tests/ecommerce-test.js` reúne configuração, `setup()` e fluxo principal. As requisições ficam separadas em `helpers/requests/` (login, cadastro e categorias); geração de valores em `helpers/utils/geradorDeDados.js`; e criação de métricas em `helpers/utils/metricas.js`. Essa divisão permite reutilizar e manter cada responsabilidade isoladamente.

**Onde foi aplicado:** imports e composição do teste em `tests/ecommerce-test.js`, linhas 1–14; requests em `helpers/requests/login.js`, `postRegister.js`, `postProducts.js` e `getCategories.js`; utilitários em `helpers/utils/geradorDeDados.js` e `metricas.js`.

---

**Alessandro Andrade**
