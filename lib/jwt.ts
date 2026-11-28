import jwt from "jsonwebtoken"

export interface TokenPayload {
  usuarioId: number
  usuarioNome: string
  usuarioNivel: number
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_KEY
  if (!secret || secret.trim().length < 16) {
    throw new Error("Variável JWT_KEY não configurada ou muito curta no .env (mínimo 16 caracteres)")
  }
  return secret
}

export function gerarToken(payload: TokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "1h" })
}

export function verificarToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, getJwtSecret())
  if (typeof decoded === "string" || typeof decoded.usuarioId !== "number") {
    throw new Error("Payload de token inválido")
  }
  return {
    usuarioId: decoded.usuarioId,
    usuarioNome: String(decoded.usuarioNome),
    usuarioNivel: Number(decoded.usuarioNivel),
  }
}
