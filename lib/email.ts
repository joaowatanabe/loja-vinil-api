import nodemailer from "nodemailer"
import type { Transporter } from "nodemailer"
import { ErroApi } from "./erros"

export interface DadosEmail {
  to: string
  subject: string
  text: string
  html: string
}

export interface ResultadoEmail {
  messageId: string
  previewUrl: string | false
}

let etherealTransporterPromise: Promise<Transporter> | null = null

async function obterTransporter(): Promise<Transporter> {
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  if (user && pass) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? "sandbox.smtp.mailtrap.io",
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user, pass },
    })
  }

  if (process.env.SMTP_AUTO_ETHEREAL === "true") {
    if (!etherealTransporterPromise) {
      etherealTransporterPromise = nodemailer.createTestAccount().then((conta) =>
        nodemailer.createTransport({
          host: conta.smtp.host,
          port: conta.smtp.port,
          secure: conta.smtp.secure,
          auth: {
            user: conta.user,
            pass: conta.pass,
          },
        })
      )
    }
    return etherealTransporterPromise
  }

  throw new ErroApi(
    502,
    "SMTP não configurado no .env (defina SMTP_USER/SMTP_PASS ou SMTP_AUTO_ETHEREAL=true)"
  )
}

export async function enviarEmail(dados: DadosEmail): Promise<ResultadoEmail> {
  const transporter = await obterTransporter().catch((erro: unknown) => {
    if (erro instanceof ErroApi) throw erro
    const msg = erro instanceof Error ? erro.message : String(erro)
    throw new ErroApi(502, `Falha ao configurar o servidor de e-mail: ${msg}`)
  })

  const from = process.env.SMTP_FROM ?? "Loja de Discos de Vinil <loja@vinil.com>"

  const info = await transporter
    .sendMail({
      from,
      to: dados.to,
      subject: dados.subject,
      text: dados.text,
      html: dados.html,
    })
    .catch((erro: { response?: string; message?: string }) => {
      throw new ErroApi(502, `Falha ao enviar o e-mail: ${erro.response ?? erro.message ?? "erro desconhecido"}`)
    })

  return {
    messageId: info.messageId,
    previewUrl: nodemailer.getTestMessageUrl(info),
  }
}
