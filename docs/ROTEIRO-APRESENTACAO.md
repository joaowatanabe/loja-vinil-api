# Roteiro de Apresentação — Trabalho #3 (5 a 10 minutos)

**Disciplina:** Desenvolvimento de Serviços e APIs (SENAC ADS) — Prof. Edécio Iepsen  
**Projeto:** `loja-vinil-api` (Node.js + Express 5 + Prisma 7 + MySQL + Zod + JWT + bcrypt + Nodemailer)

---

## Preparação antes de apresentar (2 minutos antes)

1. Ligar o MySQL (local ou Docker/Colima) e conferir o `.env` (`DATABASE_*`, `JWT_KEY`, `SMTP_*`).
2. Resetar o banco para o estado limpo do seed:
   ```bash
   npm run reset
   ```
3. Subir a API em um terminal visível:
   ```bash
   npm run dev
   ```
4. Abrir no VS Code:
   - O arquivo [`api.http`](../api.http) (com a extensão **REST Client** instalada).
   - O [`prisma/schema.prisma`](../prisma/schema.prisma) e [`src/middlewares/autenticacao.ts`](../src/middlewares/autenticacao.ts) em abas para mostrar rápido se o professor pedir.
   - Em uma aba do navegador: a caixa de entrada do **Mailtrap** (ou o link `previewUrl` do **Ethereal**, caso esteja usando `SMTP_AUTO_ETHEREAL=true`) e o Swagger em `http://localhost:3000/docs`.

> **Dica de tempo:** Execute os passos direto pelo `api.http` clicando em **Send Request** — as variáveis `@tokenUsuario`, `@tokenAdmin` e `@discoCriadoId` são preenchidas automaticamente a partir das respostas anteriores!

---

## Sequência da Demonstração (~7 minutos)

### Minuto 0:00 – 1:00 · Visão Geral do Banco (`schema.prisma`)
- Mostre rapidamente as duas novas tabelas e o relacionamento no [`prisma/schema.prisma`](../prisma/schema.prisma):
  - **`Usuario`** (`nivel`, `tentativas`, `bloqueado`, `ultimoLogin`, `codigoRecuperacao`, `codigoExpiracao`) ligado a **`Disco`** (`usuarioId` — quem cadastrou o disco) e a **`Log`** (`usuarioId`).
  - Destaque que o `seed.ts` já cria 2 usuários de teste: `admin@lojavinil.com` (nível **3**) e `operador@lojavinil.com` (nível **1**).

---

### Minuto 1:00 – 2:30 · Cadastro, Senha Forte (Zod), E-mail Único e Bcrypt (`api.http` seção 1)
1. **1.2 — Senha fraca (`400 Bad Request`):**
   ```http
   POST http://localhost:3000/usuarios
   Content-Type: application/json

   { "nome": "Aluno Teste", "email": "aluno@lojavinil.com", "senha": "abc" }
   ```
   - *Fale:* "O Zod valida composição mínima de 8 caracteres, minúscula, maiúscula, número e símbolo, devolvendo todos os erros por campo."
2. **1.3 — Cadastro válido (`201 Created`):**
   ```http
   POST http://localhost:3000/usuarios
   Content-Type: application/json

   { "nome": "João Apresentação", "email": "joao.demo@lojavinil.com", "senha": "Vinil@2026" }
   ```
   - *Fale:* "A senha é criptografada com `bcrypt` (salt 10) e nunca volta no JSON. Por padrão todo cadastro público nasce com `nivel: 1`."
3. **1.4 — E-mail duplicado (`409 Conflict`):**
   - Envie novamente com o mesmo e-mail: retorna `"Já existe um usuário cadastrado com este e-mail"`.
4. **1.1 — Listar usuários (`GET /usuarios`):**
   - Mostre que a listagem omite `senha` e `codigoRecuperacao`.

---

### Minuto 2:30 – 4:00 · Login JWT e Mensagem de Último Acesso (`api.http` seção 2)
1. **2.1 — Primeiro login (`POST /login` com `joao.demo@lojavinil.com`):**
   - Retorna `token` JWT (válido por 1h) e `"Bem-vindo, João Apresentação! Este é o seu primeiro acesso."` (`ultimoLogin: null`).
2. **2.2 — Segundo login (`POST /login` com o mesmo usuário):**
   - Agora retorna `"Bem-vindo, João Apresentação! Seu último acesso foi em DD/MM/AAAA, HH:MM:SS."`.
3. **2.3 — Login do Admin (nível 3):**
   - Logue como `admin@lojavinil.com` / `Admin@123` para preencher `@tokenAdmin`.

---

### Minuto 4:00 – 5:30 · Middleware JWT e Níveis de Acesso (`api.http` seção 3)
1. **3.1 — `POST /discos` sem token (`401 Unauthorized`):**
   - Middleware `verificaToken` barra a requisição antes de chegar na rota.
2. **3.3 — `POST /discos` com `@tokenUsuario` (nível 1) (`201 Created`):**
   - Disco criado e vinculado automaticamente ao `usuarioId` extraído do JWT (`req.usuarioId`).
3. **3.5 — `DELETE /discos/{{discoCriadoId}}` com `@tokenUsuario` (nível 1) (`403 Forbidden`):**
   - Middleware `verificaNivel(3)` barra porque exclusão na tabela principal exige nível 3.
4. **3.6 — `DELETE /discos/{{discoCriadoId}}` com `@tokenAdmin` (nível 3) (`200 OK`):**
   - Admin exclui o disco com sucesso.

---

### Minuto 5:30 – 6:30 · Bloqueio após 3 Erros e Desbloqueio (`api.http` seção 4)
1. **4.1, 4.2, 4.3 — 3 logins com senha errada para `operador@lojavinil.com`:**
   - 1ª e 2ª voltam `401` ("Restam 2 tentativa(s)" / "Restam 1 tentativa(s)").
   - 3ª volta `403` ("Usuário bloqueado após 3 tentativas inválidas").
2. **4.4 — Tentativa com a senha CORRETA (`Operador@123`):**
   - Continua `403` porque `bloqueado = true`.
3. **4.5 e 4.6 — Desbloqueio por Admin nível 3 (`PATCH /usuarios/2/desbloquear`):**
   - Zera `tentativas` e `bloqueado`; o login seguinte volta a dar `200 OK`.

---

### Minuto 6:30 – 7:30 · Recuperação de Senha por E-mail (`api.http` seção 5)
1. **5.1 — `POST /recuperacao/solicitar` (`joao.demo@lojavinil.com`):**
   - Gera código de 6 dígitos com expiração de 15 min e envia via Nodemailer.
   - Mostre o e-mail na caixa do Mailtrap (ou abra o `previewUrl` do Ethereal no navegador).
2. **5.2 — `POST /recuperacao/redefinir` com código errado (`000000`) (`400`):**
   - Mostra rejeição de código inválido.
3. **5.3 — `POST /recuperacao/redefinir` com o código real do e-mail + `NovaSenha@2026` (`200`):**
   - Atualiza hash bcrypt e invalida o código após o uso.

---

### Minuto 7:30 – 8:00 · Logs de Auditoria (`api.http` seção 6)
1. **6.1 / 6.2 — `GET /logs` sem token (`401`) ou com nível 1 (`403`).**
2. **6.3 — `GET /logs` com `@tokenAdmin` (`200`):**
   - Mostre o histórico completo em ordem decrescente: `CADASTRO`, `LOGIN_OK`, `LOGIN_FALHO`, `BLOQUEIO`, `DESBLOQUEIO`, `CADASTRO_DISCO`, `EXCLUSAO_DISCO`, `RECUPERACAO_SOLICITADA`, `ALTERACAO_SENHA` — cada um ligado ao `usuario` correspondente.

---

## Encerramento rápido (se sobrar tempo)
- Mostrar o Swagger em `http://localhost:3000/docs` com o botão **Authorize** (`bearerAuth`) configurado.
- Mostrar `npm test` rodando os 41 testes automatizados (incluindo os testes originais do Trabalho #2 intactos).
