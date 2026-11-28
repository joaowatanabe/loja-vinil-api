# Perguntas Prováveis na Apresentação — Trabalho #3

Respostas curtas e diretas para perguntas comuns do professor durante a apresentação.

---

### 1. Por que usar `bcrypt` para a senha em vez de criptografia reversível (ex.: AES)?
Porque `bcrypt` é uma função de **hash unidirecional** (não existe "descriptografar"). Se o banco de dados vazar, ninguém consegue recuperar as senhas originais — além disso, o `bcrypt` gera um *salt* aleatório por usuário (evitando ataques com *rainbow tables*) e possui custo computacional ajustável (usamos fator `10`), tornando força bruta muito lenta.

### 2. Como o login verifica a senha se o hash não pode ser revertido?
No `POST /login`, chamamos `bcrypt.compare(senhaDigitada, usuario.senha)`. O `bcrypt` extrai o *salt* que está embutido dentro do próprio hash salvo no banco, aplica o mesmo algoritmo na senha digitada e compara se os dois hashes são idênticos.

### 3. O que tem dentro do token JWT e alguém consegue ler?
Um JWT tem 3 partes separadas por ponto (`header.payload.signature`) em Base64URL:
- **Header:** algoritmo (`HS256`) e tipo (`JWT`).
- **Payload:** os dados que colocamos em `gerarToken` (`usuarioId`, `usuarioNome`, `usuarioNivel`, além de `iat` e `exp` de 1 hora).
- **Signature:** assinatura HMAC feita com a chave secreta `JWT_KEY`.

Qualquer pessoa com o token consegue **decodificar** o payload (Base64URL não é criptografia!), por isso **nunca** colocamos senha ou dado sensível no payload. Porém, ninguém consegue **alterar** o `usuarioNivel` ou o `usuarioId` sem invalidar a assinatura — o servidor detecta na hora com `jwt.verify()`.

### 4. O que o `next()` faz dentro de um middleware do Express?
O `next()` avisa o Express que o middleware atual terminou sua verificação com sucesso e pode passar a requisição para o **próximo middleware** ou para o **handler final da rota**. Se o token faltar ou o nível for insuficiente, o middleware responde com `res.status(401/403).json(...)` e **não** chama `next()`, interrompendo a requisição antes da rota executar.

### 5. Por que usar dois middlewares separados (`verificaToken` e `verificaNivel(3)`)?
Pelo princípio da responsabilidade única e reaproveitamento:
- `verificaToken` cuida de **autenticação** (*quem você é* — valida o JWT e preenche `req.usuarioId` e `req.usuarioNivel`).
- `verificaNivel(3)` cuida de **autorização** (*o que você pode fazer*). Assim, `POST /discos` usa só `verificaToken` (qualquer usuário logado pode cadastrar), enquanto `DELETE /discos/:id` encadeia `verificaToken, verificaNivel(3)` (só administrador pode excluir).

### 6. Por que não usar `usuarioId` vindo do `req.body` ao cadastrar um disco?
Porque um cliente mal-intencionado poderia enviar `"usuarioId": 1` no JSON e se passar por outro usuário. Pegando `req.usuarioId` diretamente do JWT verificado no middleware, garantimos a autoria real do registro.

### 7. Por que registrar logs de tentativas falhas (`LOGIN_FALHO`, `RECUPERACAO_FALHA`) e não só ações de sucesso?
Em segurança, falhas repetidas são o principal sinal de ataque (força bruta, enumeração de contas ou tentativa de adivinhar código de recuperação). Logar apenas sucessos deixaria o sistema cego para invasões em andamento ou tentativas bloqueadas.

### 8. Por que no `POST /login` retornamos `"Login ou senha incorretos"` quando o e-mail não existe, e no `/recuperacao/solicitar` retornamos `200` genérico?
Para evitar **enumeração de usuários**. Se a API dissesse `"E-mail não cadastrado"` no login ou na recuperação, um atacante descobriria rapidamente quais e-mails têm conta na loja para mirar phishing ou força bruta neles.

### 9. Por que o código de recuperação de senha tem validade (`codigoExpiracao`) e é apagado após o uso?
Sem expiração, um código antigo esquecido na caixa de entrada continuaria válido para sempre. Com validade de 15 minutos e limpeza (`codigoRecuperacao = null`) logo após a redefinição, garantimos que o código seja temporário e de **uso único**, impedindo ataques de *replay*.

### 10. Como garantiram que ninguém crie uma conta já com `nivel: 3` no cadastro público (`POST /usuarios`)?
O `usuarioSchema` do Zod só aceita `nome`, `email` e `senha`, e o `prisma.usuario.create` fixa `nivel: 1` no servidor. Mesmo que alguém envie `"nivel": 3` no JSON da requisição, o campo é ignorado, evitando **escalonamento de privilégios**.

### 11. O que é o erro `401` versus o erro `403`?
- **`401 Unauthorized` (Não autenticado):** faltou token ou o token é inválido/expirado — a API não sabe quem está chamando.
- **`403 Forbidden` (Proibido):** a API sabe quem é o usuário (token válido ou conta identificada), mas ele **não tem permissão** (nível menor que 3) ou está com a conta **bloqueada**.

### 12. Por que as credenciais do banco, `JWT_KEY` e SMTP ficam no `.env` e não no código?
Para evitar vazamento de segredos no histórico do Git (`.env` está no `.gitignore`) e permitir trocar de ambiente (desenvolvimento local com Ethereal/Mailtrap vs. produção) sem alterar uma linha de código. O repositório versiona apenas o `.env.example` com valores fictícios.
