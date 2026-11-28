# Guia de Segurança — Trabalho #3 (`loja-vinil-api`)

Este guia explica cada requisito de segurança implementado na API **Loja de Discos de Vinil**: **o que faz**, **qual ameaça evita**, **onde está no código (`arquivo:linha`)** e **como demonstrar**.

---

## 1. Model `Usuario` e relacionamento com `Disco`

- **O que faz:** Cria a tabela `usuarios` (`id`, `nome`, `email`, `senha`, `nivel`, `tentativas`, `bloqueado`, `ultimoLogin`, `codigoRecuperacao`, `codigoExpiracao`) e relaciona `Usuario 1:N Disco` (todo disco registra o `usuarioId` de quem o cadastrou).
- **Ameaça que evita (Por que existe):** Sem vínculo de autoria e sem tabela de usuários autenticáveis, qualquer pessoa altera o catálogo sem rastreabilidade (*Repudiation* / falta de responsabilização). Além disso, `usuarioId` é preenchido a partir do token JWT (`req.usuarioId`), nunca do corpo da requisição, evitando falsificação de autoria.
- **Onde está no código:**
  - Model `Usuario`: [`prisma/schema.prisma`](../prisma/schema.prisma#L17-L33)
  - Relacionamento em `Disco`: [`prisma/schema.prisma`](../prisma/schema.prisma#L46-L59)
  - Uso automático de `req.usuarioId` no cadastro de disco: [`src/routes/discos.ts`](../src/routes/discos.ts#L67-L93)
- **Como demonstrar:** Fazer login (`POST /login`), criar um disco (`POST /discos`) e depois consultar `GET /discos/:id` para mostrar o objeto `usuario: { id, nome }` vinculado.

---

## 2. Cadastro e Listagem de Usuários + E-mail Único

- **O que faz:** `GET /usuarios` lista usuários omitindo campos sensíveis (`senha`, `codigoRecuperacao`, `codigoExpiracao`) via `usuarioSelectPublico`. `POST /usuarios` valida os dados com Zod, impede e-mails duplicados retornando `409 Conflict`, fixa `nivel: 1` e grava o novo usuário.
- **Ameaça que evita:**
  - **Exposição de dados sensíveis:** nunca devolver o hash da senha nem tokens de recuperação nas respostas da API.
  - **Duplicidade / sequestro de conta por colisão de e-mail:** checagem explícita antes de inserir + índice `@unique` no banco.
  - **Escalonamento de privilégios:** o cadastro público fixa `nivel: 1`, ignorando qualquer tentativa de enviar `"nivel": 3` no JSON.
- **Onde está no código:**
  - `usuarioSelectPublico`: [`src/routes/usuarios.ts`](../src/routes/usuarios.ts#L12-L21)
  - `GET /usuarios`: [`src/routes/usuarios.ts`](../src/routes/usuarios.ts#L34-L46)
  - `POST /usuarios` e checagem de e-mail duplicado: [`src/routes/usuarios.ts`](../src/routes/usuarios.ts#L48-L84)
- **Como demonstrar:** Enviar `POST /usuarios` duas vezes com o mesmo e-mail (`201` na primeira, `409` na segunda) e listar com `GET /usuarios` mostrando que `senha` não aparece.

---

## 3. Senha Criptografada com `bcrypt`

- **O que faz:** Antes de salvar no MySQL, a senha em texto puro passa por `bcrypt.hash(senha, 10)` (fator de custo 10 com *salt* aleatório por usuário). No login, a verificação usa `bcrypt.compare(senha, usuario.senha)`.
- **Ameaça que evita:** Vazamento de senhas em texto puro em caso de invasão ao banco de dados, ataque por *rainbow tables* (já que cada hash tem um *salt* único) e força bruta rápida (pois `bcrypt` é propositalmente lento).
- **Onde está no código:**
  - Hash no cadastro: [`src/routes/usuarios.ts`](../src/routes/usuarios.ts#L66)
  - Hash na redefinição de senha: [`src/routes/recuperacao.ts`](../src/routes/recuperacao.ts#L132)
  - Comparação no login: [`src/routes/login.ts`](../src/routes/login.ts#L57)
- **Como demonstrar:** Mostrar no JSON de `201 Created` / `GET /usuarios` (ou via `mysql` / Prisma Studio) que no banco o campo `senha` começa com `$2b$10$...`, nunca o texto digitado.

---

## 4. Validação de Composição da Senha com Zod

- **O que faz:** `senhaForteSchema` exige no mínimo 8 caracteres, 1 letra minúscula, 1 letra maiúscula, 1 número e 1 símbolo. É reutilizado tanto no cadastro (`POST /usuarios`) quanto na redefinição de senha (`POST /recuperacao/redefinir`).
- **Ameaça que evita:** Senhas fracas e previsíveis (como `"123456"`, `"senha"`) vulneráveis a ataques de dicionário e *credential stuffing*.
- **Onde está no código:**
  - Schema reutilizável: [`lib/validacoes.ts`](../lib/validacoes.ts#L3-L9)
  - Uso em usuários: [`src/routes/usuarios.ts`](../src/routes/usuarios.ts#L31)
  - Uso em recuperação de senha: [`src/routes/recuperacao.ts`](../src/routes/recuperacao.ts#L25)
- **Como demonstrar:** Enviar `POST /usuarios` com `"senha": "abc"` e mostrar o `400 Bad Request` listando todas as 4 regras que falharam no array `erros`.

---

## 5. Login com Token JWT e Middlewares de Proteção

- **O que faz:** `POST /login` autentica o usuário e gera um token JWT assinado com `process.env.JWT_KEY` (validade de 1h) contendo `usuarioId`, `usuarioNome` e `usuarioNivel`. O middleware `verificaToken` lê o cabeçalho `Authorization: Bearer <token>`, valida a assinatura e preenche `req.usuarioId`, `req.usuarioNome` e `req.usuarioNivel` antes de chamar `next()`.
- **Rotas protegidas por `verificaToken`:**
  - `POST /discos`
  - `PUT /discos/:id`
  - `DELETE /discos/:id` (+ `verificaNivel(3)`)
  - `PATCH /usuarios/:id/desbloquear` (+ `verificaNivel(3)`)
  - `GET /logs` (+ `verificaNivel(3)`)
- **Ameaça que evita:** Acesso anônimo ou não autorizado a rotas de alteração/exclusão de catálogo e leitura de dados sensíveis, além de adulteração de identidade (qualquer alteração no payload invalida a assinatura HMAC do JWT).
- **Onde está no código:**
  - Helpers JWT (`getJwtSecret`, `gerarToken`, `verificarToken`): [`lib/jwt.ts`](../lib/jwt.ts#L9-L30)
  - Middleware `verificaToken`: [`src/middlewares/autenticacao.ts`](../src/middlewares/autenticacao.ts#L4-L26)
  - Aplicação nas rotas de discos: [`src/routes/discos.ts`](../src/routes/discos.ts#L67), [`src/routes/discos.ts`](../src/routes/discos.ts#L95), [`src/routes/discos.ts`](../src/routes/discos.ts#L124)
- **Como demonstrar:** Chamar `POST /discos` sem header `Authorization` (`401 Token não informado`), com token adulterado (`401 Token inválido ou expirado`) e com token válido (`201`).

---

## 6. Níveis de Acesso (Recurso Extra #2)

- **O que faz:** Cada usuário possui `nivel` (`1` = operador padrão, `3` = administrador). O middleware `verificaNivel(3)` confere `req.usuarioNivel >= 3` e barra com `403 Forbidden` se o nível for menor. A exclusão na tabela principal (`DELETE /discos/:id`), o desbloqueio de contas (`PATCH /usuarios/:id/desbloquear`) e a consulta de logs (`GET /logs`) exigem nível 3.
- **Ameaça que evita:** *Broken Access Control* (usuário comum autenticado executando operações destrutivas ou administrativas só porque possui um login válido).
- **Onde está no código:**
  - Campo `nivel` no schema: [`prisma/schema.prisma`](../prisma/schema.prisma#L22)
  - Middleware `verificaNivel`: [`src/middlewares/autenticacao.ts`](../src/middlewares/autenticacao.ts#L28-L38)
  - Exclusão em `Discos`: [`src/routes/discos.ts`](../src/routes/discos.ts#L124)
- **Como demonstrar:** Logar com usuário nível 1, tentar `DELETE /discos/:id` (`403 Forbidden`), depois logar com `admin@lojavinil.com` (nível 3) e repetir (`200 OK`).

---

## 7. Bloqueio após 3 Tentativas Inválidas (Recurso Extra #3)

- **O que faz:** A cada senha incorreta no `POST /login`, `tentativas` é incrementado. Na 3ª falha consecutiva, `bloqueado` passa para `true` e a conta retorna `403`. Mesmo que a senha correta seja enviada depois, o login segue bloqueado até que um administrador (nível 3) chame `PATCH /usuarios/:id/desbloquear` (ou zere no banco), que redefine `tentativas = 0` e `bloqueado = false`. Ao fazer login válido antes do bloqueio, `tentativas` volta a `0`.
- **Ameaça que evita:** Ataques automatizados de força bruta e *password spraying* contra contas válidas.
- **Onde está no código:**
  - Campos `tentativas` e `bloqueado`: [`prisma/schema.prisma`](../prisma/schema.prisma#L23-L24)
  - Contagem e bloqueio no login: [`src/routes/login.ts`](../src/routes/login.ts#L44-L88)
  - Rota de desbloqueio: [`src/routes/usuarios.ts`](../src/routes/usuarios.ts#L86-L121)
- **Como demonstrar:** Errar a senha de `operador@lojavinil.com` 3 vezes (`401`, `401`, `403`), tentar com a senha certa (`403`), desbloquear via `PATCH /usuarios/2/desbloquear` com token de admin e logar novamente (`200`).

---

## 8. Registro do Último Acesso (Recurso Extra #4)

- **O que faz:** Guarda `ultimoLogin` na tabela `usuarios`. No momento do login válido, lê o valor anterior antes de gravar `new Date()` e responde `"Bem-vindo, <Nome>! Este é o seu primeiro acesso."` (se `null`) ou `"Bem-vindo, <Nome>! Seu último acesso foi em DD/MM/AAAA, HH:MM:SS."` (fuso `America/Sao_Paulo`).
- **Ameaça que evita:** Ajuda o usuário a perceber acessos suspeitos fora de hora na própria conta (indicador simples de comprometimento de credenciais).
- **Onde está no código:**
  - Campo `ultimoLogin`: [`prisma/schema.prisma`](../prisma/schema.prisma#L25)
  - Leitura do acesso anterior e atualização: [`src/routes/login.ts`](../src/routes/login.ts#L90-L119)
  - Formatação BR: [`lib/validacoes.ts`](../lib/validacoes.ts#L18-L28)
- **Como demonstrar:** Fazer o 1º login com usuário recém-cadastrado e imediatamente repetir o `POST /login` comparando as mensagens.

---

## 9. Recuperação de Senha por E-mail (Nodemailer + `.env`)

- **O que faz:**
  1. `POST /recuperacao/solicitar` gera um código aleatório de 6 dígitos (`crypto.randomInt`) com validade de 15 minutos, salva no usuário e envia por e-mail via Nodemailer usando as variáveis SMTP do `.env` (Mailtrap ou Ethereal — zero credenciais no código).
  2. `POST /recuperacao/redefinir` valida `email`, `codigo`, `codigoExpiracao > agora` e a força da `novaSenha` (Zod), atualiza o hash `bcrypt` e apaga o código (`null`) para impedir reuso.
- **Ameaça que evita:**
  - **Enumeração de e-mails:** `/solicitar` sempre responde `200` com mensagem neutra, mesmo se o e-mail não existir.
  - **Código previsível ou eterno:** usa `crypto.randomInt` (CSPRNG), expira em 15 minutos e é de uso único.
  - **Vazamento de credenciais SMTP:** toda configuração SMTP fica em `.env` (documentada em [`.env.example`](../.env.example)).
- **Onde está no código:**
  - Helper SMTP configurável por `.env`: [`lib/email.ts`](../lib/email.ts#L19-L80)
  - Rotas de recuperação: [`src/routes/recuperacao.ts`](../src/routes/recuperacao.ts#L28-L152)
- **Como demonstrar:** Chamar `POST /recuperacao/solicitar`, abrir o e-mail no Mailtrap (ou `previewUrl` do Ethereal), testar `POST /recuperacao/redefinir` com código errado (`400`) e depois com o código certo (`200`).

---

## 10. Tabela `Log` de Auditoria

- **O que faz:** Registra eventos de segurança relacionados a `Usuario` na tabela `logs` (`acao`, `descricao`, `complemento`, `data`, `usuarioId`), cobrindo: `CADASTRO`, `LOGIN_OK`, `LOGIN_FALHO`, `LOGIN_BLOQUEADO`, `BLOQUEIO`, `DESBLOQUEIO`, `CADASTRO_DISCO`, `EDICAO_DISCO`, `EXCLUSAO_DISCO`, `RECUPERACAO_SOLICITADA`, `RECUPERACAO_FALHA` e `ALTERACAO_SENHA`. A consulta `GET /logs` exige token válido e nível 3.
- **Ameaça que evita:** Falta de monitoramento e rastreabilidade (*Insufficient Logging & Monitoring*): sem logs, ataques de força bruta, exclusões e alterações de senha passam despercebidos.
- **Onde está no código:**
  - Model `Log`: [`prisma/schema.prisma`](../prisma/schema.prisma#L35-L44)
  - Helper `registrarLog`: [`lib/logs.ts`](../lib/logs.ts#L3-L17)
  - Rota `GET /logs`: [`src/routes/logs.ts`](../src/routes/logs.ts#L8-L26)
- **Como demonstrar:** Chamar `GET /logs` sem token (`401`), com nível 1 (`403`) e com token de admin nível 3 (`200`), além de filtrar com `GET /logs?acao=LOGIN_FALHO`.
