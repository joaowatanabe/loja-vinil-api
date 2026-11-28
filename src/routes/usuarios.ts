import { Router } from "express"
import bcrypt from "bcrypt"
import { z } from "zod"
import { prisma } from "../../lib/prisma"
import { errosZod, idValido, trataErro } from "../../lib/erros"
import { registrarLog } from "../../lib/logs"
import { emailSchema, senhaForteSchema } from "../../lib/validacoes"
import { verificaNivel, verificaToken } from "../middlewares/autenticacao"

const router = Router()

const usuarioSelectPublico = {
  id: true,
  nome: true,
  email: true,
  nivel: true,
  tentativas: true,
  bloqueado: true,
  ultimoLogin: true,
  createdAt: true,
  updatedAt: true,
} as const

const usuarioSchema = z.object({
  nome: z
    .string({ message: "Nome é obrigatório" })
    .trim()
    .min(3, "Nome deve possuir no mínimo 3 caracteres")
    .max(60, "Nome deve ter no máximo 60 caracteres"),
  email: emailSchema,
  senha: senhaForteSchema,
})

router.get("/", async (req, res) => {
  // #swagger.tags = ['Usuários']
  // #swagger.summary = 'Lista todos os usuários (sem expor a senha)'
  try {
    const usuarios = await prisma.usuario.findMany({
      select: usuarioSelectPublico,
      orderBy: { id: "asc" },
    })
    res.status(200).json(usuarios)
  } catch (error) {
    trataErro(res, error)
  }
})

router.post("/", async (req, res) => {
  // #swagger.tags = ['Usuários']
  // #swagger.summary = 'Cadastra um novo usuário com senha forte e hash bcrypt'
  const valida = usuarioSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erros: errosZod(valida.error) })
    return
  }

  const { nome, email, senha } = valida.data

  try {
    const existente = await prisma.usuario.findUnique({ where: { email } })
    if (existente) {
      res.status(409).json({ erro: "Já existe um usuário cadastrado com este e-mail" })
      return
    }

    const senhaHash = await bcrypt.hash(senha, 10)

    const usuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senha: senhaHash,
        nivel: 1,
      },
      select: usuarioSelectPublico,
    })

    await registrarLog("CADASTRO", "Novo usuário cadastrado", usuario.id, usuario.email)

    res.status(201).json(usuario)
  } catch (error) {
    trataErro(res, error)
  }
})

router.patch("/:id/desbloquear", verificaToken, verificaNivel(3), async (req, res) => {
  // #swagger.tags = ['Usuários']
  // #swagger.summary = 'Desbloqueia um usuário bloqueado por tentativas inválidas (nível 3)'
  const id = idValido(req.params.id as string)
  if (!id) {
    res.status(400).json({ erro: "Código inválido" })
    return
  }

  try {
    const existente = await prisma.usuario.findUnique({ where: { id } })
    if (!existente) {
      res.status(404).json({ erro: "Usuário não encontrado" })
      return
    }

    const usuario = await prisma.usuario.update({
      where: { id },
      data: { tentativas: 0, bloqueado: false },
      select: usuarioSelectPublico,
    })

    await registrarLog(
      "DESBLOQUEIO",
      `Usuário ${usuario.email} desbloqueado pelo administrador`,
      req.usuarioId,
      `usuarioAlvoId=${usuario.id}`
    )

    res.status(200).json({
      mensagem: `Usuário ${usuario.nome} desbloqueado com sucesso`,
      usuario,
    })
  } catch (error) {
    trataErro(res, error)
  }
})

export default router
