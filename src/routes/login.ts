import { Router } from "express"
import bcrypt from "bcrypt"
import { z } from "zod"
import { prisma } from "../../lib/prisma"
import { errosZod, trataErro } from "../../lib/erros"
import { gerarToken } from "../../lib/jwt"
import { registrarLog } from "../../lib/logs"
import { emailSchema, formatarDataHoraBR } from "../../lib/validacoes"

const router = Router()

const loginSchema = z.object({
  email: emailSchema,
  senha: z.string({ message: "Senha é obrigatória" }).min(1, "Senha é obrigatória"),
})

router.post("/", async (req, res) => {
  /*
    #swagger.tags = ['Autenticação']
    #swagger.summary = 'Autentica usuário e retorna token JWT'
    #swagger.description = 'Verifica credenciais com bcrypt, controla bloqueio após 3 tentativas inválidas, registra último acesso e retorna token JWT válido por 1 hora.'
  */
  const valida = loginSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erros: errosZod(valida.error) })
    return
  }

  const { email, senha } = valida.data

  try {
    const usuario = await prisma.usuario.findUnique({ where: { email } })
    if (!usuario) {
      await registrarLog(
        "LOGIN_FALHO",
        "Tentativa de login com e-mail não cadastrado",
        null,
        email
      )
      res.status(401).json({ erro: "Login ou senha incorretos" })
      return
    }

    if (usuario.bloqueado) {
      await registrarLog(
        "LOGIN_BLOQUEADO",
        "Tentativa de login em conta bloqueada",
        usuario.id,
        usuario.email
      )
      res.status(403).json({
        erro: "Usuário bloqueado por excesso de tentativas inválidas. Solicite o desbloqueio ao administrador.",
      })
      return
    }

    const senhaConfere = await bcrypt.compare(senha, usuario.senha)
    if (!senhaConfere) {
      const tentativas = usuario.tentativas + 1
      const bloqueado = tentativas >= 3

      await prisma.usuario.update({
        where: { id: usuario.id },
        data: { tentativas, bloqueado },
      })

      if (bloqueado) {
        await registrarLog(
          "BLOQUEIO",
          "Usuário bloqueado após 3 tentativas inválidas de login",
          usuario.id
        )
        res.status(403).json({
          erro: "Login ou senha incorretos. Usuário bloqueado após 3 tentativas inválidas.",
        })
        return
      }

      await registrarLog(
        "LOGIN_FALHO",
        `Tentativa de login inválida (${tentativas}/3)`,
        usuario.id
      )
      res.status(401).json({
        erro: `Login ou senha incorretos. Restam ${3 - tentativas} tentativa(s).`,
      })
      return
    }

    const acessoAnterior = usuario.ultimoLogin
    const agora = new Date()

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { tentativas: 0, ultimoLogin: agora },
    })

    const token = gerarToken({
      usuarioId: usuario.id,
      usuarioNome: usuario.nome,
      usuarioNivel: usuario.nivel,
    })

    const mensagem = acessoAnterior
      ? `Bem-vindo, ${usuario.nome}! Seu último acesso foi em ${formatarDataHoraBR(acessoAnterior)}.`
      : `Bem-vindo, ${usuario.nome}! Este é o seu primeiro acesso.`

    await registrarLog("LOGIN_OK", "Login realizado com sucesso", usuario.id)

    res.status(200).json({
      mensagem,
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      nivel: usuario.nivel,
      ultimoLogin: acessoAnterior,
      token,
    })
  } catch (error) {
    trataErro(res, error)
  }
})

export default router
