import { Router } from "express"
import { prisma } from "../../lib/prisma"
import { trataErro } from "../../lib/erros"
import { verificaNivel, verificaToken } from "../middlewares/autenticacao"

const router = Router()

router.get("/", verificaToken, verificaNivel(3), async (req, res) => {
  // #swagger.tags = ['Logs']
  // #swagger.summary = 'Lista os últimos registros de auditoria e segurança (nível 3)'
  const acao = typeof req.query.acao === "string" ? req.query.acao.trim() : undefined

  try {
    const logs = await prisma.log.findMany({
      where: acao ? { acao } : undefined,
      include: {
        usuario: {
          select: { id: true, nome: true, email: true, nivel: true },
        },
      },
      orderBy: { data: "desc" },
      take: 100,
    })
    res.status(200).json(logs)
  } catch (error) {
    trataErro(res, error)
  }
})

export default router
