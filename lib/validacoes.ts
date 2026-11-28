import { z } from "zod"

export const senhaForteSchema = z
  .string({ message: "Senha é obrigatória" })
  .min(8, "Senha deve possuir no mínimo 8 caracteres")
  .regex(/[a-z]/, "Senha deve possuir pelo menos uma letra minúscula")
  .regex(/[A-Z]/, "Senha deve possuir pelo menos uma letra maiúscula")
  .regex(/[0-9]/, "Senha deve possuir pelo menos um número")
  .regex(/[^A-Za-z0-9]/, "Senha deve possuir pelo menos um símbolo (ex.: @, #, !, $)")

export const emailSchema = z
  .string({ message: "E-mail é obrigatório" })
  .trim()
  .toLowerCase()
  .max(60, "E-mail deve ter no máximo 60 caracteres")
  .pipe(z.email("E-mail inválido"))

export function formatarDataHoraBR(data: Date): string {
  return data.toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}
