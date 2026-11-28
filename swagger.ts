// swagger.ts (na raiz do projeto)
import swaggerAutogen from "swagger-autogen"

const doc = {
  info: {
    title: "API da Loja de Discos de Vinil",
    description:
      "Gêneros, discos, clientes, vendas com transação, autenticação JWT, níveis de acesso, recuperação de senha e logs de auditoria",
    version: "2.0.0",
  },
  servers: [{ url: "http://localhost:3000" }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  tags: [
    { name: "Usuários" },
    { name: "Autenticação" },
    { name: "Recuperação de Senha" },
    { name: "Logs" },
    { name: "Gêneros" },
    { name: "Discos" },
    { name: "Clientes" },
    { name: "Vendas", description: "Inclusão e exclusão são transações" },
  ],
}

const outputFile = "./swagger-output.json"
const routes = ["./src/server.ts"]   // só o arquivo que registra as rotas: ele segue os imports

swaggerAutogen({ openapi: "3.0.0" })(outputFile, routes, doc)
