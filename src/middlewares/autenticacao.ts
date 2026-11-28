import { NextFunction, Request, Response } from "express"
import { verificarToken } from "../../lib/jwt"

export function verificaToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ erro: "Token não informado" })
    return
  }

  const token = authHeader.slice(7).trim()
  if (!token) {
    res.status(401).json({ erro: "Token não informado" })
    return
  }

  try {
    const payload = verificarToken(token)
    req.usuarioId = payload.usuarioId
    req.usuarioNome = payload.usuarioNome
    req.usuarioNivel = payload.usuarioNivel
    next()
  } catch {
    res.status(401).json({ erro: "Token inválido ou expirado" })
  }
}

export function verificaNivel(nivelMinimo: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.usuarioNivel === undefined || req.usuarioNivel < nivelMinimo) {
      res.status(403).json({
        erro: `Acesso negado: esta operação exige nível ${nivelMinimo} (seu nível é ${req.usuarioNivel ?? 0})`,
      })
      return
    }
    next()
  }
}
