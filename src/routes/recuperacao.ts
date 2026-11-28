import crypto from "node:crypto"
import bcrypt from "bcrypt"
import { Router } from "express"
import { z } from "zod"
import { prisma } from "../../lib/prisma"
import { enviarEmail } from "../../lib/email"
import { errosZod, trataErro } from "../../lib/erros"
import { registrarLog } from "../../lib/logs"
import { emailSchema, senhaForteSchema } from "../../lib/validacoes"

const router = Router()

const MINUTOS_EXPIRACAO = 15

const solicitarSchema = z.object({
  email: emailSchema,
})

const redefinirSchema = z.object({
  email: emailSchema,
  codigo: z
    .string({ message: "Código é obrigatório" })
    .trim()
    .length(6, "Código deve possuir exatamente 6 dígitos"),
  novaSenha: senhaForteSchema,
})

router.post("/solicitar", async (req, res) => {
  /*
    #swagger.tags = ['Recuperação de Senha']
    #swagger.summary = 'Envia código de recuperação de senha para o e-mail do usuário'
  */
  const valida = solicitarSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erros: errosZod(valida.error) })
    return
  }

  const { email } = valida.data
  const respostaPadrao = "Se o e-mail estiver cadastrado, um código de recuperação foi enviado."

  try {
    const usuario = await prisma.usuario.findUnique({ where: { email } })
    if (!usuario) {
      await registrarLog(
        "RECUPERACAO_SOLICITADA",
        "Solicitação de recuperação para e-mail não cadastrado",
        null,
        email
      )
      res.status(200).json({ mensagem: respostaPadrao })
      return
    }

    const codigo = crypto.randomInt(100000, 1000000).toString()
    const expiracao = new Date(Date.now() + MINUTOS_EXPIRACAO * 60 * 1000)

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        codigoRecuperacao: codigo,
        codigoExpiracao: expiracao,
      },
    })

    const envio = await enviarEmail({
      to: usuario.email,
      subject: "Código de recuperação de senha - Loja de Discos de Vinil",
      text: `Olá, ${usuario.nome}! Seu código de recuperação é ${codigo}. Ele expira em ${MINUTOS_EXPIRACAO} minutos.`,
      html: `
        <div style="font-family: Helvetica, Arial, sans-serif; line-height: 1.5;">
          <h2>Recuperação de Senha — Loja de Discos de Vinil</h2>
          <p>Olá, <strong>${usuario.nome}</strong>!</p>
          <p>Recebemos uma solicitação para redefinir sua senha. Use o código abaixo:</p>
          <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; background: #f4f4f4; padding: 12px 18px; display: inline-block;">
            ${codigo}
          </p>
          <p>Este código expira em <strong>${MINUTOS_EXPIRACAO} minutos</strong>.</p>
          <p>Se você não solicitou a alteração, ignore este e-mail.</p>
        </div>
      `,
    })

    await registrarLog(
      "RECUPERACAO_SOLICITADA",
      "Código de recuperação de senha enviado por e-mail",
      usuario.id
    )

    res.status(200).json({
      mensagem: respostaPadrao,
      ...(envio.previewUrl ? { previewUrl: envio.previewUrl } : {}),
    })
  } catch (error) {
    trataErro(res, error)
  }
})

router.post("/redefinir", async (req, res) => {
  /*
    #swagger.tags = ['Recuperação de Senha']
    #swagger.summary = 'Valida o código recebido por e-mail e altera a senha'
  */
  const valida = redefinirSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erros: errosZod(valida.error) })
    return
  }

  const { email, codigo, novaSenha } = valida.data

  try {
    const usuario = await prisma.usuario.findUnique({ where: { email } })

    const codigoValido =
      usuario !== null &&
      usuario.codigoRecuperacao === codigo &&
      usuario.codigoExpiracao !== null &&
      usuario.codigoExpiracao > new Date()

    if (!codigoValido) {
      await registrarLog(
        "RECUPERACAO_FALHA",
        "Código de recuperação inválido ou expirado",
        usuario?.id ?? null,
        email
      )
      res.status(400).json({ erro: "Código de recuperação inválido ou expirado" })
      return
    }

    const senhaHash = await bcrypt.hash(novaSenha, 10)

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        senha: senhaHash,
        codigoRecuperacao: null,
        codigoExpiracao: null,
      },
    })

    await registrarLog(
      "ALTERACAO_SENHA",
      "Senha redefinida via código de recuperação",
      usuario.id
    )

    res.status(200).json({ mensagem: "Senha alterada com sucesso" })
  } catch (error) {
    trataErro(res, error)
  }
})

export default router
