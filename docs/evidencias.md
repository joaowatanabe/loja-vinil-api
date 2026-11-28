# Evidências de Testes — Trabalho #3 (`loja-vinil-api`)

Execução real realizada em **28/11/2026** contra servidor local Express (`tsx src/server.ts`) conectado ao MySQL 8.0 (via Docker/Colima) e envio de e-mails via Ethereal SMTP (`SMTP_AUTO_ETHEREAL=true`).

---

## Parte 1 — Suíte Automatizada (`npm test`: 41/41 passando)

```text
> loja-vinil-api@1.0.0 test
> tsx --test tests/api.test.ts

▶ Docs
  ✔ GET /docs -> 200 (30.932333ms)
✔ Docs (31.427667ms)
▶ Gêneros
  ✔ lista os gêneros do seed (86.183541ms)
  ✔ busca por id (11.167166ms)
  ✔ 404 para id inexistente (2.80525ms)
  ✔ 400 para id inválido (3.70475ms)
  ✔ 400 no formato Zod (12.503291ms)
  ✔ criar, atualizar e excluir (46.788541ms)
  ✔ PUT em id inexistente -> 404 (15.392ms)
  ✔ 409 ao excluir gênero com discos (8.757083ms)
✔ Gêneros (187.765292ms)
▶ Discos
  ✔ lista com gênero e usuário incluso (4.793916ms)
  ✔ busca por id (3.562333ms)
  ✔ 404 e 400 de id (1.699333ms)
  ✔ 400 Zod com vários campos (86.309167ms)
  ✔ criar, atualizar e excluir (autenticado nível 3) (129.769708ms)
  ✔ criar com gênero inexistente -> 409 (87.000166ms)
  ✔ PUT em id inexistente -> 404 (89.134916ms)
✔ Discos (402.528625ms)
▶ Clientes
  ✔ lista (3.613042ms)
  ✔ busca por id com vendas (6.909584ms)
  ✔ 404 e 400 de id (3.352709ms)
  ✔ 400 Zod (2.015583ms)
  ✔ criar, atualizar, 409 e excluir (40.226125ms)
  ✔ PUT com e-mail de outro cliente -> 409 (5.309458ms)
✔ Clientes (61.751583ms)
▶ Vendas (transação)
  ✔ venda do último exemplar -> 201 e efeitos (34.027167ms)
  ✔ segunda venda idêntica -> 400 e nada muda (12.902667ms)
  ✔ 404 para cliente inexistente sem efeitos (11.412333ms)
  ✔ 404 para disco inexistente sem efeitos (12.152958ms)
  ✔ 400 Zod no corpo da venda (1.505541ms)
  ✔ quantidade maior que o estoque -> 400 sem efeitos (12.43ms)
  ✔ não exclui cliente com compras (409) (6.010083ms)
  ✔ lista vendas inclui a venda criada (3.416583ms)
  ✔ DELETE /vendas/:id estorna estoque e totalGasto (15.041125ms)
  ✔ DELETE repetido -> 404; id inválido -> 400 (2.595792ms)
  ✔ concorrência: 5 vendas paralelas de 1 exemplar -> só uma vence (124.425375ms)
✔ Vendas (transação) (236.354625ms)
▶ Segurança (Trabalho #3)
  ✔ GET /usuarios lista usuários sem expor senha (2.0705ms)
  ✔ POST /usuarios valida senha fraca com Zod -> 400 (1.199042ms)
  ✔ POST /usuarios cadastra com sucesso (201) e impede e-mail duplicado (409) (79.788958ms)
  ✔ POST /login registra primeiro acesso e depois último acesso (158.247542ms)
  ✔ JWT e níveis de acesso em /discos (95.464542ms)
  ✔ bloqueio após 3 tentativas inválidas e desbloqueio pelo admin (418.837416ms)
  ✔ recuperação de senha: envia código, rejeita inválido/fraco, redefine e invalida reuso (4326.907625ms)
  ✔ GET /logs exige nível 3 e registra ações de segurança (84.959375ms)
✔ Segurança (Trabalho #3) (5167.776125ms)
ℹ tests 41
ℹ suites 6
ℹ pass 41
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6276.674708
```

---

## Parte 2 — Requisições e Respostas Reais por Rota (incluindo erros)

### 1. Listar usuários (`GET /usuarios`)

```http
GET /usuarios
```

**Resposta (200):**

```json
[
  {
    "id": 1,
    "nome": "Administrador",
    "email": "admin@lojavinil.com",
    "nivel": 3,
    "tentativas": 0,
    "bloqueado": false,
    "ultimoLogin": null,
    "createdAt": "2026-11-28T21:15:27.092Z",
    "updatedAt": "2026-11-28T21:15:27.092Z"
  },
  {
    "id": 2,
    "nome": "Operador Loja",
    "email": "operador@lojavinil.com",
    "nivel": 1,
    "tentativas": 0,
    "bloqueado": false,
    "ultimoLogin": null,
    "createdAt": "2026-11-28T21:15:27.167Z",
    "updatedAt": "2026-11-28T21:15:27.167Z"
  }
]
```

### 2. Erro 400 — Senha fraca com Zod (`POST /usuarios`)

```http
POST /usuarios
{
  "nome": "Aluno Teste",
  "email": "joao.demo@lojavinil.com",
  "senha": "abc"
}
```

**Resposta (400):**

```json
{
  "erros": [
    {
      "campo": "senha",
      "mensagem": "Senha deve possuir no mínimo 8 caracteres"
    },
    {
      "campo": "senha",
      "mensagem": "Senha deve possuir pelo menos uma letra maiúscula"
    },
    {
      "campo": "senha",
      "mensagem": "Senha deve possuir pelo menos um número"
    },
    {
      "campo": "senha",
      "mensagem": "Senha deve possuir pelo menos um símbolo (ex.: @, #, !, $)"
    }
  ]
}
```

### 3. Cadastro válido com bcrypt e nível 1 (`POST /usuarios`)

```http
POST /usuarios
{
  "nome": "João Apresentação",
  "email": "joao.demo@lojavinil.com",
  "senha": "Vinil@2026"
}
```

**Resposta (201):**

```json
{
  "id": 3,
  "nome": "João Apresentação",
  "email": "joao.demo@lojavinil.com",
  "nivel": 1,
  "tentativas": 0,
  "bloqueado": false,
  "ultimoLogin": null,
  "createdAt": "2026-11-28T21:15:28.773Z",
  "updatedAt": "2026-11-28T21:15:28.773Z"
}
```

### 4. Erro 409 — E-mail duplicado (`POST /usuarios`)

```http
POST /usuarios
{
  "nome": "Outro João",
  "email": "joao.demo@lojavinil.com",
  "senha": "Vinil@2026"
}
```

**Resposta (409):**

```json
{
  "erro": "Já existe um usuário cadastrado com este e-mail"
}
```

### 5. Primeiro login — JWT + primeiro acesso (`POST /login`)

```http
POST /login
{
  "email": "joao.demo@lojavinil.com",
  "senha": "Vinil@2026"
}
```

**Resposta (200):**

```json
{
  "mensagem": "Bem-vindo, João Apresentação! Este é o seu primeiro acesso.",
  "id": 3,
  "nome": "João Apresentação",
  "email": "joao.demo@lojavinil.com",
  "nivel": 1,
  "ultimoLogin": null,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...<token-jwt-omitido>"
}
```

### 6. Segundo login — último acesso preenchido (`POST /login`)

```http
POST /login
{
  "email": "joao.demo@lojavinil.com",
  "senha": "Vinil@2026"
}
```

**Resposta (200):**

```json
{
  "mensagem": "Bem-vindo, João Apresentação! Seu último acesso foi em 28/11/2026, 18:15:28.",
  "id": 3,
  "nome": "João Apresentação",
  "email": "joao.demo@lojavinil.com",
  "nivel": 1,
  "ultimoLogin": "2026-11-28T21:15:28.860Z",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...<token-jwt-omitido>"
}
```

### 7. Login Admin nível 3 (`POST /login`)

```http
POST /login
{
  "email": "admin@lojavinil.com",
  "senha": "Admin@123"
}
```

**Resposta (200):**

```json
{
  "mensagem": "Bem-vindo, Administrador! Este é o seu primeiro acesso.",
  "id": 1,
  "nome": "Administrador",
  "email": "admin@lojavinil.com",
  "nivel": 3,
  "ultimoLogin": null,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...<token-jwt-omitido>"
}
```

### 8. Erro 401 — `POST /discos` sem token

```http
POST /discos
{
  "titulo": "Blue Train",
  "artista": "John Coltrane",
  "ano": 1957,
  "preco": 249.9,
  "estoque": 3,
  "generoId": 5
}
```

**Resposta (401):**

```json
{
  "erro": "Token não informado"
}
```

### 9. Sucesso 201 — `POST /discos` com token nível 1 (vincula `usuarioId`)

```http
POST /discos
Authorization: Bearer <TOKEN>
{
  "titulo": "Blue Train",
  "artista": "John Coltrane",
  "ano": 1957,
  "preco": 249.9,
  "estoque": 3,
  "generoId": 5
}
```

**Resposta (201):**

```json
{
  "id": 33,
  "titulo": "Blue Train",
  "artista": "John Coltrane",
  "ano": 1957,
  "preco": "249.9",
  "estoque": 3,
  "generoId": 5,
  "usuarioId": 3
}
```

### 10. Erro 403 — `DELETE /discos/:id` com nível 1 (só nível 3)

```http
DELETE /discos/33
Authorization: Bearer <TOKEN>
```

**Resposta (403):**

```json
{
  "erro": "Acesso negado: esta operação exige nível 3 (seu nível é 1)"
}
```

### 11. Sucesso 200 — `DELETE /discos/:id` com nível 3

```http
DELETE /discos/33
Authorization: Bearer <TOKEN>
```

**Resposta (200):**

```json
{
  "id": 33,
  "titulo": "Blue Train",
  "artista": "John Coltrane",
  "ano": 1957,
  "preco": "249.9",
  "estoque": 3,
  "generoId": 5,
  "usuarioId": 3
}
```

### 12. Bloqueio após 3 tentativas inválidas (`POST /login`)

- **Tentativa 1/3 (401):**
  ```json
  { "erro": "Login ou senha incorretos. Restam 2 tentativa(s)." }
  ```
- **Tentativa 2/3 (401):**
  ```json
  { "erro": "Login ou senha incorretos. Restam 1 tentativa(s)." }
  ```
- **Tentativa 3/3 (403 — conta bloqueada):**
  ```json
  { "erro": "Login ou senha incorretos. Usuário bloqueado após 3 tentativas inválidas." }
  ```
- **Tentativa com a senha CORRETA enquanto bloqueado (403):**
  ```json
  { "erro": "Usuário bloqueado por excesso de tentativas inválidas. Solicite o desbloqueio ao administrador." }
  ```

### 13. Desbloqueio pelo Admin nível 3 (`PATCH /usuarios/2/desbloquear`)

```http
PATCH /usuarios/2/desbloquear
Authorization: Bearer <TOKEN_ADMIN>
```

**Resposta (200):**

```json
{
  "mensagem": "Usuário Operador Loja desbloqueado com sucesso",
  "usuario": {
    "id": 2,
    "nome": "Operador Loja",
    "email": "operador@lojavinil.com",
    "nivel": 1,
    "tentativas": 0,
    "bloqueado": false,
    "ultimoLogin": null,
    "createdAt": "2026-11-28T21:15:27.167Z",
    "updatedAt": "2026-11-28T21:15:29.336Z"
  }
}
```

### 14. Login volta a funcionar após desbloqueio (`POST /login`)

**Resposta (200):**

```json
{
  "mensagem": "Bem-vindo, Operador Loja! Este é o seu primeiro acesso.",
  "id": 2,
  "nome": "Operador Loja",
  "email": "operador@lojavinil.com",
  "nivel": 1,
  "ultimoLogin": null,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 15. Recuperação — Solicitar código por e-mail (`POST /recuperacao/solicitar`)

```http
POST /recuperacao/solicitar
{
  "email": "joao.demo@lojavinil.com"
}
```

**Resposta (200):**

```json
{
  "mensagem": "Se o e-mail estiver cadastrado, um código de recuperação foi enviado.",
  "previewUrl": "https://ethereal.email/message/awtEcjsrpuHBlAD6awtEdXnSi3L0eGqOAAAAAQgcuIx9G5erm-oI09vTdLE"
}
```

### 16. Recuperação — Código inválido (`400`)

```http
POST /recuperacao/redefinir
{
  "email": "joao.demo@lojavinil.com",
  "codigo": "000000",
  "novaSenha": "NovaSenha@2026"
}
```

**Resposta (400):**

```json
{
  "erro": "Código de recuperação inválido ou expirado"
}
```

### 17. Recuperação — Redefinir senha com código válido (`200`) e novo login

```http
POST /recuperacao/redefinir
{
  "email": "joao.demo@lojavinil.com",
  "codigo": "796125",
  "novaSenha": "NovaSenha@2026"
}
```

**Resposta (200):**

```json
{
  "mensagem": "Senha alterada com sucesso"
}
```

**Login com a nova senha (200):**

```json
{
  "mensagem": "Bem-vindo, João Apresentação! Seu último acesso foi em 28/11/2026, 18:15:28.",
  "id": 3,
  "nome": "João Apresentação",
  "email": "joao.demo@lojavinil.com",
  "nivel": 1,
  "ultimoLogin": "2026-11-28T21:15:28.945Z",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 18. Logs de auditoria (`GET /logs` — nível 3)

```http
GET /logs
Authorization: Bearer <TOKEN_ADMIN>
```

**Resposta (200 — trecho dos 17 registros gerados na sessão):**

```json
[
  {
    "id": 17,
    "acao": "LOGIN_OK",
    "descricao": "Login realizado com sucesso",
    "complemento": null,
    "data": "2026-11-28T21:15:35.415Z",
    "usuarioId": 1,
    "usuario": { "id": 1, "nome": "Administrador", "email": "admin@lojavinil.com", "nivel": 3 }
  },
  {
    "id": 15,
    "acao": "ALTERACAO_SENHA",
    "descricao": "Senha redefinida via código de recuperação",
    "complemento": null,
    "data": "2026-11-28T21:15:35.232Z",
    "usuarioId": 3,
    "usuario": { "id": 3, "nome": "João Apresentação", "email": "joao.demo@lojavinil.com", "nivel": 1 }
  },
  {
    "id": 14,
    "acao": "RECUPERACAO_FALHA",
    "descricao": "Código de recuperação inválido ou expirado",
    "complemento": "joao.demo@lojavinil.com",
    "data": "2026-11-28T21:15:33.829Z",
    "usuarioId": 3,
    "usuario": { "id": 3, "nome": "João Apresentação", "email": "joao.demo@lojavinil.com", "nivel": 1 }
  },
  {
    "id": 11,
    "acao": "DESBLOQUEIO",
    "descricao": "Usuário operador@lojavinil.com desbloqueado pelo administrador",
    "complemento": "usuarioAlvoId=2",
    "data": "2026-11-28T21:15:29.340Z",
    "usuarioId": 1,
    "usuario": { "id": 1, "nome": "Administrador", "email": "admin@lojavinil.com", "nivel": 3 }
  },
  {
    "id": 9,
    "acao": "BLOQUEIO",
    "descricao": "Usuário bloqueado após 3 tentativas inválidas de login",
    "complemento": null,
    "data": "2026-11-28T21:15:29.324Z",
    "usuarioId": 2,
    "usuario": { "id": 2, "nome": "Operador Loja", "email": "operador@lojavinil.com", "nivel": 1 }
  },
  {
    "id": 6,
    "acao": "EXCLUSAO_DISCO",
    "descricao": "Disco \"Blue Train\" excluído",
    "complemento": "discoId=33",
    "data": "2026-11-28T21:15:29.084Z",
    "usuarioId": 1,
    "usuario": { "id": 1, "nome": "Administrador", "email": "admin@lojavinil.com", "nivel": 3 }
  },
  {
    "id": 5,
    "acao": "CADASTRO_DISCO",
    "descricao": "Disco \"Blue Train\" cadastrado",
    "complemento": "discoId=33",
    "data": "2026-11-28T21:15:29.075Z",
    "usuarioId": 3,
    "usuario": { "id": 3, "nome": "João Apresentação", "email": "joao.demo@lojavinil.com", "nivel": 1 }
  },
  {
    "id": 1,
    "acao": "CADASTRO",
    "descricao": "Novo usuário cadastrado",
    "complemento": "joao.demo@lojavinil.com",
    "data": "2026-11-28T21:15:28.782Z",
    "usuarioId": 3,
    "usuario": { "id": 3, "nome": "João Apresentação", "email": "joao.demo@lojavinil.com", "nivel": 1 }
  }
]
```

### 19. E-mail com histórico de compras do cliente (`GET /clientes/email/1`)

```http
GET /clientes/email/1
```

**Resposta (200):**

```json
{
  "mensagem": "E-mail enviado para ana@email.com",
  "id": "<3439dcb5-e1c5-af24-9c0b-1083cfd7afb3@vinil.com>",
  "previewUrl": "https://ethereal.email/message/awtEeDsrpuHBlAGeawtEe3xXAa9ZcNGJAAAAAf81Ocfs-RLOzWgGypepKCY"
}
```
