import { prisma } from "./prisma"

export async function registrarLog(
  acao: string,
  descricao: string,
  usuarioId?: number | null,
  complemento?: string
) {
  await prisma.log.create({
    data: {
      acao,
      descricao,
      usuarioId: usuarioId ?? null,
      complemento: complemento ?? null,
    },
  })
}
