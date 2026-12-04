# Trabalho #3 — Passo a Passo da Apresentação (Guia de Estudo)

**Projeto:** Loja de Discos de Vinil (`loja-vinil-api`)  
**Disciplina:** Desenvolvimento de Serviços e APIs — SENAC ADS (Prof. Edécio Iepsen)  
**Duração prevista:** ~10 minutos  
**Ferramentas:** Terminal (`npm run dev`) + Bruno (pasta `Apresentacao`, ambiente **Local**) + Navegador (Mailtrap/Ethereal)

---

## 1. Checklist antes da aula (faça 5 minutos antes)

- [ ] **1. Conferir o `.env`:** garantir que `DATABASE_*`, `JWT_KEY` e `SMTP_*` estão preenchidos na pasta principal do projeto.
- [ ] **2. Conferir o MySQL no ar:** garantir que o banco `loja_vinil` está rodando na porta configurada (`3306`).
- [ ] **3. Resetar o banco para o estado limpo:**
  ```bash
  npm run reset
  ```
  *(Isso recria as tabelas e roda o `seed.ts`: cria `admin@lojavinil.com` nível 3 e `operador@lojavinil.com` nível 1, além de gêneros, discos, clientes e vendas.)*
- [ ] **4. Subir a API em um terminal visível:**
  ```bash
  npm run dev
  ```
  Confirme que apareceu: `Servidor rodando na porta 3000 - docs em http://localhost:3000/docs`.
- [ ] **5. Abrir o Bruno:** abrir a coleção `bruno/`, selecionar o ambiente **Local** (no canto superior direito) e expandir a pasta **Apresentacao** (itens `01` a `23`).
- [ ] **6. Abrir o e-mail no navegador:** deixar sua caixa do **Mailtrap** aberta (ou, se estiver usando `SMTP_AUTO_ETHEREAL=true`, basta clicar no link `previewUrl` que aparece na resposta do passo 17).
- [ ] **7. Deixar os arquivos-chave abertos no VS Code (caso o professor peça para ver o código):**
  - `prisma/schema.prisma`
  - `src/middlewares/autenticacao.ts`
  - `src/routes/login.ts`
  - `src/routes/recuperacao.ts`

---

## 2. Roteiro passo a passo no Bruno (01 a 23)

> **Regra de ouro:** Siga a ordem de `01` até `23`. Os pedidos salvam automaticamente `{{demoEmail}}`, `{{demoUsuarioId}}`, `{{tokenUsuario}}`, `{{token}}` e `{{demoDiscoId}}` para os passos seguintes.

---

### Bloco 1 — Cadastro, Senha Forte (Zod), Bcrypt e E-mail Único (0:00 – 2:30)

#### `01. Listar usuários` (`GET /usuarios`)
- **O que clicar:** Abra `01. Listar usuários` → clique em **Send**.
- **O que aparece:** `200 OK` com os usuários iniciais (`admin@lojavinil.com` nível 3 e `operador@lojavinil.com` nível 1). Repare que o campo `senha` **não aparece**.
- **O que falar:** *"Aqui estão os usuários iniciais criados pelo seed. A listagem usa um `select` específico no Prisma para nunca expor a senha nem códigos de recuperação."*
- **Por que funciona:** **Projeção segura (`usuarioSelectPublico`)** — igual a um crachá de funcionário: mostra nome e cargo, mas nunca a senha do cofre.

#### `02. Cadastro senha fraca (400)` (`POST /usuarios`)
- **O que clicar:** Abra `02. Cadastro senha fraca (400)` → clique em **Send** (body já vem com `"senha": "abc"`).
- **O que aparece:** `400 Bad Request` com `{ "erros": [...] }` listando tudo o que faltou (mínimo 8 caracteres, maiúscula, número e símbolo).
- **O que falar:** *"Antes de salvar no banco, o Zod valida a composição da senha e devolve todas as regras que não foram atendidas."*
- **Por que funciona:** **Validação de entrada (Zod)** — é o porteiro na entrada da API: barra dados fracos antes mesmo de tocar no banco.

#### `03. Cadastrar usuário (201)` (`POST /usuarios`)
- **O que clicar:** Abra `03. Cadastrar usuário (201)` → clique em **Send** (usa `Vinil@2026` e gera um e-mail único `bruno.XXXXXX@lojavinil.com` automaticamente).
- **O que aparece:** `201 Created` com o usuário criado, `nivel: 1` e sem o campo `senha`.
- **O que falar:** *"Com uma senha forte, o usuário é cadastrado. A senha passa pelo `bcrypt` com salt 10, e o servidor fixa `nivel: 1` para ninguém se cadastrar como administrador."*
- **Por que funciona:** **Hash unidirecional (`bcrypt`)** — transformar a senha em hash é como bater uma fruta no liquidificador: você faz a vitamina (o hash), mas nunca consegue transformar a vitamina de volta na fruta original.

#### `04. E-mail duplicado (409)` (`POST /usuarios`)
- **O que clicar:** Abra `04. E-mail duplicado (409)` → clique em **Send** (reutiliza `{{demoEmail}}` do passo 03).
- **O que aparece:** `409 Conflict` com `"Já existe um usuário cadastrado com este e-mail"`.
- **O que falar:** *"Se tentarmos cadastrar o mesmo e-mail de novo, a API bloqueia com 409 Conflict."*
- **Por que funciona:** **Unicidade de identificador** — evita duas contas com o mesmo e-mail (checagem na rota + `@unique` no banco).

---

### Bloco 2 — Login, JWT e Último Acesso (2:30 – 4:00)

#### `05. Login primeiro acesso (JWT)` (`POST /login`)
- **O que clicar:** Abra `05. Login primeiro acesso (JWT)` → clique em **Send**.
- **O que aparece:** `200 OK`, `"mensagem": "Bem-vindo, ...! Este é o seu primeiro acesso."`, `"ultimoLogin": null` e o campo `"token"`.
- **O que falar:** *"No primeiro login, o `bcrypt.compare` valida a senha, a API informa que é o primeiro acesso e gera um token JWT válido por 1 hora."*
- **Por que funciona:** **JWT (JSON Web Token)** — funciona como uma pulseira de festa VIP assinada com chave secreta (`JWT_KEY`): tem seu ID e seu nível lá dentro, e ninguém consegue falsificar sem quebrar a assinatura.

#### `06. Login último acesso` (`POST /login`)
- **O que clicar:** Abra `06. Login último acesso` → clique em **Send**.
- **O que aparece:** `200 OK`, `"mensagem": "Bem-vindo, ...! Seu último acesso foi em DD/MM/AAAA, HH:MM:SS."`.
- **O que falar:** *"No segundo login em diante, a API mostra a data e hora do acesso anterior no fuso de Brasília e atualiza o campo `ultimoLogin`."*
- **Por que funciona:** **Rastreamento de sessão** — ajuda o usuário a perceber se alguém entrou na conta dele em um horário suspeito.

#### `07. Login Admin (nível 3)` (`POST /login`)
- **O que clicar:** Abra `07. Login Admin (nível 3)` → clique em **Send** (`admin@lojavinil.com` / `Admin@123`).
- **O que aparece:** `200 OK` com `nivel: 3` e `token` salvo em `{{token}}`.
- **O que falar:** *"Agora faço login como administrador nível 3 para obter o token administrativo que vamos usar nas próximas rotas."*
- **Por que funciona:** Mesmo mecanismo de JWT, mas o payload agora carrega `usuarioNivel: 3`.

---

### Bloco 3 — Token JWT e Níveis de Acesso (4:00 – 5:30)

#### `08. Incluir disco sem token (401)` (`POST /discos`)
- **O que clicar:** Abra `08. Incluir disco sem token (401)` → clique em **Send**.
- **O que aparece:** `401 Unauthorized` (`"Token não informado"`).
- **O que falar:** *"Sem enviar o token no header `Authorization: Bearer`, o middleware `verificaToken` barra a requisição antes de chegar na rota."*
- **Por que funciona:** **Autenticação (`401`)** — "quem é você?". Sem pulseira, você nem entra no evento.

#### `09. Incluir disco com token nível 1 (201)` (`POST /discos`)
- **O que clicar:** Abra `09. Incluir disco com token nível 1 (201)` → clique em **Send**.
- **O que aparece:** `201 Created` com `usuarioId` preenchido automaticamente com o ID do usuário nível 1.
- **O que falar:** *"Um usuário nível 1 pode cadastrar discos, e o `usuarioId` vem do token JWT verificado, nunca do body da requisição, para ninguém falsificar a autoria."*
- **Por que funciona:** **Autoria confiável** — o servidor confia apenas no crachá que ele mesmo assinou (`req.usuarioId`), nunca no que o cliente escreveu no JSON.

#### `10. Excluir disco com nível 1 (403)` (`DELETE /discos/{{demoDiscoId}}`)
- **O que clicar:** Abra `10. Excluir disco com nível 1 (403)` → clique em **Send**.
- **O que aparece:** `403 Forbidden` (`"Acesso negado: esta operação exige nível 3 (seu nível é 1)"`).
- **O que falar:** *"Para excluir um disco, além do token, o middleware `verificaNivel(3)` exige nível 3. Mesmo autenticado, o nível 1 recebe 403 Forbidden."*
- **Por que funciona:** **Autorização (`403`)** — "eu sei quem você é, mas você não tem permissão para essa porta".

#### `11. Excluir disco como Admin nível 3 (200)` (`DELETE /discos/{{demoDiscoId}}`)
- **O que clicar:** Abra `11. Excluir disco como Admin nível 3 (200)` → clique em **Send**.
- **O que aparece:** `200 OK` com os dados do disco excluído.
- **O que falar:** *"Com o token do administrador nível 3, o middleware libera e o disco é excluído."*
- **Por que funciona:** Separação de responsabilidades em dois middlewares encadeados: `verificaToken, verificaNivel(3)`.

---

### Bloco 4 — Bloqueio após 3 Erros e Desbloqueio pelo Admin (5:30 – 7:00)

#### `12`, `13`, `14` — Bloqueio tentativa 1/3, 2/3 e 3/3 (`POST /login`)
- **O que clicar:** Execute `12`, depois `13`, depois `14` (todos com senha errada para `{{demoEmail}}`).
- **O que aparece:**
  - `12`: `401` (`"Restam 2 tentativa(s)."`)
  - `13`: `401` (`"Restam 1 tentativa(s)."`)
  - `14`: `403` (`"Usuário bloqueado após 3 tentativas inválidas."`)
- **O que falar:** *"A cada erro o contador `tentativas` sobe. Na terceira falha seguida, o sistema marca `bloqueado = true` e trava a conta."*
- **Por que funciona:** **Proteção contra força bruta** — igual a um cartão de banco que bloqueia após 3 senhas erradas para impedir que um robô fique chutando senhas.

#### `15. Login em conta bloqueada com senha certa (403)` (`POST /login`)
- **O que clicar:** Abra `15. Login em conta bloqueada com senha certa (403)` → clique em **Send** (usa a senha correta `Vinil@2026`).
- **O que aparece:** `403 Forbidden` (`"Usuário bloqueado por excesso de tentativas inválidas..."`).
- **O que falar:** *"Mesmo digitando a senha certa agora, a conta continua bloqueada até um administrador liberar."*
- **Por que funciona:** A rota checa `if (usuario.bloqueado)` **antes** de comparar a senha.

#### `16. Desbloquear usuário (Admin nível 3)` (`PATCH /usuarios/{{demoUsuarioId}}/desbloquear`)
- **O que clicar:** Abra `16. Desbloquear usuário (Admin nível 3)` → clique em **Send**.
- **O que aparece:** `200 OK` com `bloqueado: false` e `tentativas: 0`.
- **O que falar:** *"O administrador usa seu token nível 3 para zerar as tentativas e desbloquear a conta."*
- **Por que funciona:** Apenas nível 3 pode reverter o bloqueio, gerando registro de auditoria (`DESBLOQUEIO`).

---

### Bloco 5 — Recuperação de Senha por E-mail (7:00 – 9:00)

#### `17. Solicitar recuperação de senha (e-mail)` (`POST /recuperacao/solicitar`)
- **O que clicar:** Abra `17. Solicitar recuperação de senha (e-mail)` → clique em **Send**.
- **O que aparece:** `200 OK` com mensagem padrão (e `previewUrl` se estiver usando Ethereal automático).
- **O que fazer na hora:** Abra a caixa do **Mailtrap** no navegador (ou clique no `previewUrl` da resposta) e **copie o código de 6 dígitos**.
- **O que falar:** *"A API gera um código aleatório de 6 dígitos com validade de 15 minutos e envia por e-mail via Nodemailer."*
- **Por que funciona:** **Código temporário fora de banda** — só quem tem acesso à caixa de e-mail real consegue pegar o código.

#### `18. Redefinir senha com código errado (400)` (`POST /recuperacao/redefinir`)
- **O que clicar:** Abra `18. Redefinir senha com código errado (400)` → clique em **Send** (código `"000000"`).
- **O que aparece:** `400 Bad Request` (`"Código de recuperação inválido ou expirado"`).
- **O que falar:** *"Se alguém tentar chutar um código inválido, a API rejeita e grava `RECUPERACAO_FALHA` nos logs."*
- **Por que funciona:** Valida código exato + data de expiração (`codigoExpiracao > new Date()`).

#### `19. Redefinir senha (colar código do e-mail)` (`POST /recuperacao/redefinir`)
- **O que clicar:** Abra `19. Redefinir senha` → substitua `"COLE_O_CODIGO_AQUI"` pelo **código de 6 dígitos** que chegou no e-mail → clique em **Send**.
- **O que aparece:** `200 OK` (`"Senha alterada com sucesso"`).
- **O que falar:** *"Com o código correto, o Zod valida a nova senha forte, o `bcrypt` gera o novo hash e o código é apagado do banco para não ser reutilizado."*
- **Por que funciona:** **Uso único** — limpar `codigoRecuperacao = null` impede que o mesmo código seja usado duas vezes.

#### `20. Login com a senha nova (200)` (`POST /login`)
- **O que clicar:** Abra `20. Login com a senha nova (200)` → clique em **Send** (`NovaSenha@2026`).
- **O que aparece:** `200 OK` com novo `token`.
- **O que falar:** *"Testando o login com a senha nova: acesso liberado."*

#### `21. Login com a senha antiga (401)` (`POST /login`)
- **O que clicar:** Abra `21. Login com a senha antiga (401)` → clique em **Send** (`Vinil@2026`).
- **O que aparece:** `401 Unauthorized`.
- **O que falar:** *"E a senha antiga não funciona mais."*

---

### Bloco 6 — Logs de Auditoria (9:00 – 10:00)

#### `22. Listar logs de auditoria (Admin nível 3)` (`GET /logs`)
- **O que clicar:** Abra `22. Listar logs de auditoria (Admin nível 3)` → clique em **Send**.
- **O que aparece:** `200 OK` com todos os eventos da apresentação em ordem decrescente (`CADASTRO`, `LOGIN_OK`, `CADASTRO_DISCO`, `EXCLUSAO_DISCO`, `LOGIN_FALHO`, `BLOQUEIO`, `LOGIN_BLOQUEADO`, `DESBLOQUEIO`, `RECUPERACAO_SOLICITADA`, `RECUPERACAO_FALHA`, `ALTERACAO_SENHA`).
- **O que falar:** *"Toda ação crítica e toda tentativa falha ficam registradas na tabela `logs` ligadas ao usuário, para auditoria."*
- **Por que funciona:** **Rastreabilidade (Auditoria)** — é a caixa-preta do sistema: registra tanto sucessos quanto ataques/falhas.

#### `23. Listar logs com nível 1 (403)` (`GET /logs`)
- **O que clicar:** Abra `23. Listar logs com nível 1 (403)` → clique em **Send**.
- **O que aparece:** `403 Forbidden`.
- **O que falar:** *"E apenas administradores nível 3 conseguem consultar os logs."*

---

## 3. O que mostrar no terminal e no código

### No terminal (`npm run dev`)
- Mostre o servidor rodando limpo na porta `3000` e, se quiser impressionar no final, rode `npm test` em outro terminal para mostrar os **41 testes automatizados passando**.

### No código (se o professor pedir para abrir)
1. **`src/middlewares/autenticacao.ts`**
   - `verificaToken`: lê `req.headers.authorization`, valida o `Bearer <token>` com `verificarToken(token)`, preenche `req.usuarioId`, `req.usuarioNome`, `req.usuarioNivel` e chama `next()`.
   - `verificaNivel(nivelMinimo)`: confere `req.usuarioNivel < nivelMinimo` e retorna `403` sem chamar `next()`.
2. **`src/routes/login.ts`**
   - Checagem de `usuario.bloqueado` antes do `bcrypt.compare`.
   - Contagem de `tentativas` até `>= 3` para bloquear.
   - Geração do `token` com `gerarToken(...)` e formatação da mensagem de `ultimoLogin`.
3. **`src/routes/recuperacao.ts`**
   - `crypto.randomInt(100000, 1000000)` + expiração de 15 minutos (`MINUTOS_EXPIRACAO`).
   - Envio via `enviarEmail(...)` (`lib/email.ts`).
   - Limpeza de `codigoRecuperacao: null` e `codigoExpiracao: null` após redefinir.

---

## 4. "Se o professor pedir…"

- **"...escreve um body na hora para testar":**
  - Vá na aba **Body → JSON** de qualquer `POST`/`PUT`/`PATCH` no Bruno, edite os campos diretamente (ex.: mude `"senha": "abc"` para `"Senha123"` sem símbolo) e clique em **Send**.
- **"...troca o token para testar outro usuário":**
  - Vá na aba **Auth → Bearer** da requisição (ou clique no nome do ambiente **Local** no canto superior direito) e cole o token retornado no `/login`, ou altere `{{token}}` / `{{tokenUsuario}}`.
- **"...o que acontece com body inválido (faltando campo ou tipo errado)?":**
  - O Zod intercepta no `safeParse(req.body)` e retorna `400 Bad Request` com `{ "erros": [...] }` antes de chegar no Prisma.
- **Perguntas rápidas que o professor costuma fazer:**
  - *Por que `bcrypt` e não AES?* Porque `bcrypt` é hash unidirecional (não dá para descriptografar se o banco vazar) e usa salt aleatório por usuário.
  - *Dá para ler o conteúdo do JWT?* Sim, o payload é Base64URL (não é criptografado), por isso nunca colocamos senha lá. Mas ninguém consegue alterar o `nivel` sem invalidar a assinatura feita com `JWT_KEY`.
  - *Qual a diferença de `401` para `403`?* `401` = não autenticado (faltou token ou token inválido). `403` = autenticado/identificado, mas sem permissão (nível insuficiente ou conta bloqueada).
  - *Por que o `POST /recuperacao/solicitar` sempre retorna 200 mesmo se o e-mail não existir?* Para evitar enumeração de usuários (não revelar quais e-mails têm conta na loja).

---

## 5. "Se algo der errado" (Plano B rápido)

| Problema | Causa provável | Como resolver em 10 segundos |
|---|---|---|
| **Erro de `JWT_KEY` no terminal** | `.env` sem `JWT_KEY` ou com menos de 16 caracteres | Confira o `.env` na raiz da pasta onde você rodou `npm run dev` e reinicie o servidor. |
| **`401 Token não informado` ou `Token inválido`** | Pulou os passos de login (`05` ou `07`) ou o token expirou (1h) | Rode `05. Login primeiro acesso` (atualiza `{{tokenUsuario}}`) e `07. Login Admin` (atualiza `{{token}}`). |
| **E-mail não chega no Mailtrap** | Credenciais `SMTP_USER`/`SMTP_PASS` vazias ou limite de envios/segundo do plano grátis | Se `SMTP_AUTO_ETHEREAL=true`, clique no `previewUrl` que veio na própria resposta JSON do passo `17`. Se deu erro de muitos e-mails por segundo no Mailtrap, aguarde 10 segundos e clique em **Send** de novo. |
| **Usuário ficou bloqueado durante o teste** | Errou a senha 3 vezes sem querer | Rode o passo `16. Desbloquear usuário (Admin nível 3)` ou rode `npm run reset` no terminal. |
| **Banco fora do ar (`P1001`)** | Serviço MySQL parado | Inicie o MySQL local (Ajustes do Sistema → MySQL → Start) e rode `npm run dev` novamente. |
