# Roteiro de Apresentação — Trabalho #3 (10 minutos)

**Disciplina:** Desenvolvimento de Serviços e APIs (SENAC ADS) — Prof. Edécio Iepsen  
**Projeto:** `loja-vinil-api` (Node.js + Express 5 + Prisma 7 + MySQL + Zod + JWT + bcrypt + Nodemailer)

---

## Preparação antes de apresentar (2 minutos antes)

1. Conferir que o MySQL está rodando e que o `.env` tem `DATABASE_*`, `JWT_KEY` e `SMTP_*` configurados (`SMTP_AUTO_ETHEREAL=true` ou Mailtrap).
2. Resetar o banco para o estado limpo do seed:
   ```bash
   npm run reset
   ```
3. Subir a API em um terminal visível:
   ```bash
   npm run dev
   ```
4. Abrir o **Bruno** com a pasta `bruno/` e selecionar o ambiente **Local** (`http://localhost:3000`).
5. Deixar abertos no VS Code (para mostrar rápido se o professor pedir):
   - [`prisma/schema.prisma`](../prisma/schema.prisma)
   - [`src/middlewares/autenticacao.ts`](../src/middlewares/autenticacao.ts)
   - [`src/routes/login.ts`](../src/routes/login.ts)
   - [`src/routes/recuperacao.ts`](../src/routes/recuperacao.ts)
6. Deixar uma aba do navegador pronta para abrir o **Mailtrap** (ou o `previewUrl` do **Ethereal**) e o Swagger em `http://localhost:3000/docs`.

> **Dica:** A pasta `Apresentacao` no Bruno já está numerada de **01 a 23** exatamente na ordem da fala e preenche automaticamente as variáveis `{{demoEmail}}`, `{{demoUsuarioId}}`, `{{tokenUsuario}}`, `{{token}}` e `{{demoDiscoId}}`.

---

## Sequência da Demonstração (~10 minutos)

### 0:00 – 1:00 · Visão Geral do Banco (`schema.prisma`)
- Mostre as tabelas `Usuario` (`nivel`, `tentativas`, `bloqueado`, `ultimoLogin`, `codigoRecuperacao`, `codigoExpiracao`), `Disco` (`usuarioId`) e `Log` (`usuarioId`).
- Destaque que o `seed.ts` cria 2 usuários: `admin@lojavinil.com` (nível **3**) e `operador@lojavinil.com` (nível **1**).

---

### 1:00 – 2:30 · Cadastro, Senha Forte (Zod), Bcrypt e E-mail Único (`01` a `04`)
1. **`01. Listar usuários`** (`GET /usuarios`) → `200 OK`
   - Mostra que `senha` e `codigoRecuperacao` nunca são retornados (`usuarioSelectPublico`).
2. **`02. Cadastro senha fraca (400)`** (`POST /usuarios`) → `400 Bad Request`
   - Mostra a validação Zod (`senhaForteSchema`) listando todas as regras descumpridas.
3. **`03. Cadastrar usuário (201)`** (`POST /usuarios`) → `201 Created`
   - Cadastra com `Vinil@2026`, grava hash `bcrypt` (salt 10) e fixa `nivel: 1` no servidor. Salva `{{demoEmail}}` e `{{demoUsuarioId}}`.
4. **`04. E-mail duplicado (409)`** (`POST /usuarios`) → `409 Conflict`
   - Reenvia `{{demoEmail}}` e retorna `"Já existe um usuário cadastrado com este e-mail"`.

---

### 2:30 – 4:00 · Login JWT e Último Acesso (`05` a `07`)
1. **`05. Login primeiro acesso (JWT)`** (`POST /login`) → `200 OK`
   - Compara a senha com `bcrypt.compare`, retorna `"Este é o seu primeiro acesso."` e gera o JWT (`{{tokenUsuario}}`, nível 1).
2. **`06. Login último acesso`** (`POST /login`) → `200 OK`
   - No segundo login, exibe `"Seu último acesso foi em DD/MM/AAAA, HH:MM:SS."` (fuso `America/Sao_Paulo`).
3. **`07. Login Admin (nível 3)`** (`POST /login`) → `200 OK`
   - Loga como `admin@lojavinil.com` / `Admin@123` e salva `{{token}}` (nível 3).

---

### 4:00 – 5:30 · Token JWT e Níveis de Acesso (`08` a `11`)
1. **`08. Incluir disco sem token (401)`** (`POST /discos`) → `401 Unauthorized`
   - Middleware `verificaToken` barra a requisição antes da rota.
2. **`09. Incluir disco com token nível 1 (201)`** (`POST /discos`) → `201 Created`
   - Nível 1 consegue cadastrar e `usuarioId` é preenchido automaticamente do JWT (`req.usuarioId`). Salva `{{demoDiscoId}}`.
3. **`10. Excluir disco com nível 1 (403)`** (`DELETE /discos/{{demoDiscoId}}`) → `403 Forbidden`
   - Middleware `verificaNivel(3)` barra a exclusão porque nível 1 não tem permissão.
4. **`11. Excluir disco como Admin nível 3 (200)`** (`DELETE /discos/{{demoDiscoId}}`) → `200 OK`
   - Admin nível 3 exclui o disco com sucesso.

---

### 5:30 – 7:00 · Bloqueio após 3 Erros e Desbloqueio (`12` a `16`)
1. **`12`, `13`, `14` — 3 tentativas erradas para `{{demoEmail}}`** → `401`, `401`, `403`
   - Na 3ª falha, `bloqueado` vira `true` e grava log `BLOQUEIO`.
2. **`15. Login em conta bloqueada com senha certa (403)`** → `403 Forbidden`
   - Mesmo com a senha correta (`Vinil@2026`), a conta continua bloqueada.
3. **`16. Desbloquear usuário (Admin nível 3)`** (`PATCH /usuarios/{{demoUsuarioId}}/desbloquear`) → `200 OK`
   - Admin zera `tentativas` e `bloqueado = false`.

---

### 7:00 – 9:00 · Recuperação de Senha por E-mail (`17` a `21`)
1. **`17. Solicitar recuperação de senha (e-mail)`** (`POST /recuperacao/solicitar`) → `200 OK`
   - Gera código de 6 dígitos (expira em 15 min) e envia por e-mail. Abra o Mailtrap ou o link `previewUrl` do Ethereal na resposta e copie o código.
2. **`18. Redefinir senha com código errado (400)`** (`POST /recuperacao/redefinir`) → `400 Bad Request`
   - Código `"000000"` é rejeitado e gera log `RECUPERACAO_FALHA`.
3. **`19. Redefinir senha (colar código do e-mail)`** (`POST /recuperacao/redefinir`) → `200 OK`
   - Cole o código real no lugar de `"COLE_O_CODIGO_AQUI"` e envie. A senha é atualizada com `bcrypt` e o código é apagado.
4. **`20. Login com a senha nova (200)`** → `200 OK` com novo JWT.
5. **`21. Login com a senha antiga (401)`** → `401 Unauthorized` (senha antiga não vale mais).

---

### 9:00 – 10:00 · Logs de Auditoria (`22` e `23`)
1. **`22. Listar logs de auditoria (Admin nível 3)`** (`GET /logs`) → `200 OK`
   - Mostra toda a trilha de auditoria da apresentação em ordem decrescente.
2. **`23. Listar logs com nível 1 (403)`** (`GET /logs`) → `403 Forbidden`
   - Confirma que operador comum não acessa logs de auditoria.

---

## Material de Apoio
- Guia completo para estudar e apresentar: [`docs/PASSO-A-PASSO-APRESENTACAO.md`](PASSO-A-PASSO-APRESENTACAO.md)
- Perguntas prováveis do professor: [`docs/PERGUNTAS-PROVAVEIS.md`](PERGUNTAS-PROVAVEIS.md)
