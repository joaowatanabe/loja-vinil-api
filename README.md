# API da Loja de Discos de Vinil

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-000000?logo=jsonwebtokens&logoColor=white)

API REST para gerenciar uma loja de discos de vinil — **gêneros**, **discos**, **clientes**, **vendas** e **controle de acesso**. Inclui registro e estorno transacional de vendas, envio de e-mails com Nodemailer, documentação interativa em Swagger (`/docs`) e camada completa de autenticação, autorização e auditoria.

Desenvolvimento de Serviços e APIs — ADS SENAC Pelotas

---

## Funcionalidades

### Gestão da Loja (Base)
- **CRUD completo** de `generos`, `discos` e `clientes` com validação de entrada via **Zod 4** e tratamento centralizado de erros (`400`, `404`, `409`, `502`, `500`) em `lib/erros.ts`.
- **Vendas em transação atômica (`POST /vendas`):** em uma única `prisma.$transaction`, valida cliente e disco, realiza baixa condicional de estoque (`where: { estoque: { gte: quant } }`, evitando estoque negativo sob concorrência), registra o preço congelado do momento e incrementa `totalGasto` do cliente.
- **Estorno transacional (`DELETE /vendas/:id`):** remove a venda, devolve as cópias ao estoque do disco e abate o valor do `totalGasto`.
- **E-mail com histórico de compras (`GET /clientes/email/:id`):** gera tabela HTML com todas as compras do cliente e envia via Nodemailer.
- **Documentação Swagger (`/docs`):** interface OpenAPI 3 gerada por `swagger-autogen` com suporte a autenticação `BearerAuth`.

---

## Segurança

| Recurso | Como funciona |
|---|---|
| **Hash de senha (`bcrypt`)** | Senhas nunca são armazenadas em texto puro. Cadastro (`POST /usuarios`) e redefinição aplicam `bcrypt.hash(senha, 10)` com salt aleatório por usuário; o login valida com `bcrypt.compare`. |
| **E-mail único (`409`)** | `POST /usuarios` normaliza o e-mail (`trim().toLowerCase()`), verifica duplicidade antes de inserir e garante unicidade com `@unique` no banco, retornando `409 Conflict` com mensagem clara. |
| **Senha forte (Zod)** | `senhaForteSchema` (`lib/validacoes.ts`) exige mínimo de 8 caracteres, 1 letra minúscula, 1 letra maiúscula, 1 número e 1 símbolo, listando todas as regras descumpridas. |
| **JWT + Middlewares** | `POST /login` assina um token JWT (validade 1h) com `JWT_KEY` contendo `usuarioId`, `usuarioNome` e `usuarioNivel`. O middleware `verificaToken` valida o header `Authorization: Bearer <token>` e anexa os dados na requisição; o cadastro de disco registra `usuarioId` do token (nunca do corpo). |
| **Níveis de acesso** | Usuários possuem campo `nivel` (`1` = operador padrão no cadastro público, `3` = administrador). O middleware `verificaNivel(3)` restringe exclusão na tabela principal (`DELETE /discos/:id`), desbloqueio de contas e leitura de logs apenas ao nível 3 (`403 Forbidden` para níveis inferiores). |
| **Bloqueio após 3 erros** | Senhas incorretas incrementam `tentativas`. Na 3ª falha consecutiva, `bloqueado` passa a `true` (`403`) mesmo que a senha correta seja enviada depois. Um administrador nível 3 pode desbloquear via `PATCH /usuarios/:id/desbloquear`. |
| **Último acesso no login** | O campo `ultimoLogin` registra a data/hora de cada login válido e o retorno exibe *"Bem-vindo, ...! Este é o seu primeiro acesso."* ou *"Seu último acesso foi em DD/MM/AAAA, HH:MM:SS."* (fuso `America/Sao_Paulo`). |
| **Recuperação de senha por e-mail** | `POST /recuperacao/solicitar` gera código aleatório de 6 dígitos (`crypto.randomInt`) válido por 15 minutos e envia por SMTP configurável no `.env` (Mailtrap ou Ethereal, sem credenciais no código). `POST /recuperacao/redefinir` valida o código, aplica `senhaForteSchema`, atualiza o hash `bcrypt` e invalida o código após uso único. |
| **Logs de auditoria** | A tabela `logs` (ligada a `Usuario`) grava eventos críticos e tentativas falhas: `CADASTRO`, `LOGIN_OK`, `LOGIN_FALHO`, `LOGIN_BLOQUEADO`, `BLOQUEIO`, `DESBLOQUEIO`, `CADASTRO_DISCO`, `EDICAO_DISCO`, `EXCLUSAO_DISCO`, `RECUPERACAO_SOLICITADA`, `RECUPERACAO_FALHA` e `ALTERACAO_SENHA`. |

---

## Tabela de Rotas

| Método | Rota | Descrição | Protegida? | Nível |
|---|---|---|---|---|
| `GET` | `/usuarios` | Lista usuários (sem expor `senha` ou código) | Não | — |
| `POST` | `/usuarios` | Cadastra usuário com senha forte e `bcrypt` | Não | — |
| `PATCH` | `/usuarios/:id/desbloquear` | Zera tentativas e desbloqueia conta | Sim (JWT) | **3** |
| `POST` | `/login` | Autentica, controla bloqueio e gera JWT | Não | — |
| `POST` | `/recuperacao/solicitar` | Envia código de 6 dígitos por e-mail | Não | — |
| `POST` | `/recuperacao/redefinir` | Valida código e redefine a senha | Não | — |
| `GET` | `/logs` | Lista os 100 últimos logs (aceita `?acao=...`) | Sim (JWT) | **3** |
| `GET` | `/discos` | Lista discos com gênero e usuário criador | Não | — |
| `GET` | `/discos/:id` | Busca disco por ID | Não | — |
| `POST` | `/discos` | Cadastra disco vinculado ao usuário do JWT | Sim (JWT) | 1+ |
| `PUT` | `/discos/:id` | Atualiza disco | Sim (JWT) | 1+ |
| `DELETE` | `/discos/:id` | Exclui disco (409 se houver vendas) | Sim (JWT) | **3** |
| `GET` | `/generos`, `/generos/:id` | Lista ou busca gêneros | Não | — |
| `POST`, `PUT`, `DELETE` | `/generos`, `/generos/:id` | Cadastra, atualiza ou exclui gênero | Não | — |
| `GET` | `/clientes`, `/clientes/:id` | Lista ou busca clientes (com vendas) | Não | — |
| `POST`, `PUT`, `DELETE` | `/clientes`, `/clientes/:id` | Cadastra, atualiza ou exclui cliente | Não | — |
| `GET` | `/clientes/email/:id` | Envia por e-mail o histórico de compras | Não | — |
| `GET`, `POST`, `DELETE` | `/vendas`, `/vendas/:id` | Lista, registra ou estorna venda (transação) | Não | — |
| `GET` | `/docs` | Documentação interativa Swagger UI | Não | — |

---

## Modelo de Dados

```mermaid
erDiagram
    USUARIO ||--o{ DISCO : "cadastra"
    USUARIO ||--o{ LOG : "gera"
    GENERO ||--o{ DISCO : "classifica"
    DISCO ||--o{ VENDA : "é vendido em"
    CLIENTE ||--o{ VENDA : "realiza"

    USUARIO {
        int id PK
        string nome "VarChar(60)"
        string email UK "VarChar(60)"
        string senha "VarChar(100) bcrypt"
        smallint nivel "default 1"
        smallint tentativas "default 0"
        boolean bloqueado "default false"
        datetime ultimoLogin "nullable"
        string codigoRecuperacao "nullable"
        datetime codigoExpiracao "nullable"
    }
    LOG {
        int id PK
        string acao "VarChar(40)"
        string descricao "VarChar(160)"
        string complemento "nullable"
        datetime data "default now()"
        int usuarioId FK "nullable"
    }
    GENERO {
        int id PK
        string nome UK "VarChar(30)"
    }
    DISCO {
        int id PK
        string titulo "VarChar(60)"
        string artista "VarChar(60)"
        smallint ano
        decimal preco "9,2"
        smallint estoque "default 0"
        int generoId FK
        int usuarioId FK
    }
    CLIENTE {
        int id PK
        string nome "VarChar(40)"
        string email UK "VarChar(60)"
        decimal totalGasto "10,2 - default 0"
    }
    VENDA {
        int id PK
        int clienteId FK
        int discoId FK
        smallint quant
        decimal preco "preço congelado"
        datetime data "default now()"
    }
```

---

## Como Rodar Passo a Passo

**Pré-requisitos:** Node.js 20.19+ (testado no 24) e MySQL 8 rodando localmente.

```bash
# 1. Instalar dependências (o postinstall já executa `prisma generate`)
npm install

# 2. Criar o .env a partir do modelo (nunca versionar o .env)
cp .env.example .env
```

Edite o `.env` com os dados do seu MySQL, uma `JWT_KEY` secreta (mín. 16 caracteres) e suas credenciais SMTP:

```env
DATABASE_URL="mysql://usuario:senha@localhost:3306/loja_vinil"
DATABASE_USER="usuario"
DATABASE_PASSWORD="senha"
DATABASE_NAME="loja_vinil"
DATABASE_HOST="localhost"
DATABASE_PORT=3306

JWT_KEY="troque-por-uma-chave-secreta-forte-e-aleatoria"

# Mailtrap sandbox, Ethereal ou outro SMTP
SMTP_HOST="sandbox.smtp.mailtrap.io"
SMTP_PORT=587
SMTP_SECURE="false"
SMTP_USER="seu_usuario_smtp"
SMTP_PASS="sua_senha_smtp"
SMTP_FROM="Loja de Discos de Vinil <loja@vinil.com>"

# Opcional: "true" cria conta temporária do Ethereal se SMTP_USER/SMTP_PASS estiverem vazios
SMTP_AUTO_ETHEREAL="false"
```

```bash
# 3. Criar o banco e aplicar todas as migrations
npx prisma migrate dev

# 4. Popular o banco (2 usuários, 10 gêneros, 32 discos, 14 clientes e 26 vendas)
npx prisma db seed

# 5. (Opcional) Atualizar o swagger-output.json
npm run swagger

# 6. Subir a API em modo watch
npm run dev
```

A API responderá em `http://localhost:3000` e a documentação em `http://localhost:3000/docs`.

**Usuários criados pelo seed:**
- **Admin (nível 3):** `admin@lojavinil.com` / `Admin@123`
- **Operador (nível 1):** `operador@lojavinil.com` / `Operador@123`

> Para restaurar o estado inicial e zerar os IDs a qualquer momento, execute `npm run reset`.

---

## Como Testar

### 1. Testes Automatizados (`41` testes com `node:test`)
Com a API rodando (`npm run dev`) e o banco recém-populado (`npm run reset`):

```bash
npm test
```

### 2. VS Code REST Client (`api.http`)
Instale a extensão **REST Client** (`humao.rest-client`), abra [`api.http`](api.http) e clique em **Send Request** em cada bloco (cobre sucessos, senha fraca, e-mail duplicado, token ausente/inválido, nível insuficiente, bloqueio após 3 erros, desbloqueio, recuperação de senha e logs).

### 3. Coleção do Bruno (`bruno/`)
Abra a pasta `bruno/` no app Bruno e selecione o environment **Local** (`baseUrl = http://localhost:3000`). A pasta `Apresentacao` segue a ordem exata da demonstração (01 a 23) e preenche automaticamente as variáveis `{{token}}` (nível 3) e `{{tokenUsuario}}` (nível 1) usadas pelas rotas protegidas em `Discos`.

Para rodar toda a coleção via terminal:

```bash
cd bruno && npx @usebruno/cli run --env Local -r
```

> **Observação:** Na execução automatizada pelo terminal, apenas o passo `19. Redefinir senha` falha propositalmente porque exige colar o código de 6 dígitos recebido no e-mail. Todos os demais passos passam 100%.

---

## Estrutura de Pastas

```text
loja-vinil-api/
├── bruno/                      # Coleção Bruno (Apresentacao, Generos, Discos, Clientes, Vendas, Demo)
├── docs/                       # Guias de estudo, roteiro, perguntas e evidências
├── lib/
│   ├── email.ts                # Transporte Nodemailer configurável por .env (Mailtrap / Ethereal)
│   ├── erros.ts                # ErroApi, errosZod, idValido e trataErro
│   ├── jwt.ts                  # Geração e validação de tokens JWT (JWT_KEY)
│   ├── logs.ts                 # Helper registrarLog para auditoria
│   ├── prisma.ts               # PrismaClient com adapter MariaDB
│   └── validacoes.ts           # senhaForteSchema, emailSchema e formatarDataHoraBR
├── prisma/
│   ├── migrations/             # Histórico de migrations do Prisma
│   ├── schema.prisma           # Models Genero, Usuario, Log, Disco, Cliente, Venda
│   └── seed.ts                 # Dados iniciais de usuários e catálogo
├── src/
│   ├── middlewares/
│   │   └── autenticacao.ts     # verificaToken e verificaNivel
│   ├── routes/                 # usuarios, login, recuperacao, logs, discos, generos, clientes, vendas
│   ├── types/express.d.ts      # Tipagem de req.usuarioId / usuarioNome / usuarioNivel
│   └── server.ts               # Configuração do Express e /docs
├── tests/api.test.ts           # 41 testes end-to-end
├── .env.example                # Modelo de variáveis de ambiente (sem credenciais reais)
├── api.http                    # Requisições prontas para REST Client
├── prisma.config.ts            # Configuração do Prisma 7
├── swagger.ts                  # Gerador OpenAPI
└── swagger-output.json         # Especificação gerada
```

---

## Documentação Adicional

- [`docs/GUIA-SEGURANCA.md`](docs/GUIA-SEGURANCA.md) — explicação de cada requisito, ameaça mitigada, `arquivo:linha` e como demonstrar.
- [`docs/ROTEIRO-APRESENTACAO.md`](docs/ROTEIRO-APRESENTACAO.md) — passo a passo de demonstração (5–10 min).
- [`docs/PERGUNTAS-PROVAVEIS.md`](docs/PERGUNTAS-PROVAVEIS.md) — perguntas técnicas comuns com respostas curtas.
- [`docs/evidencias.md`](docs/evidencias.md) — saídas reais capturadas das rotas e da suíte de 41 testes.

---

## Autor

**João Vicente Watanabe** — GitHub: [@joaowatanabe](https://github.com/joaowatanabe)
