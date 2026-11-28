import "express"

declare global {
  namespace Express {
    interface Request {
      usuarioId?: number
      usuarioNome?: string
      usuarioNivel?: number
    }
  }
}
