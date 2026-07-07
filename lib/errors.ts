/**
 * Erro de domínio com status HTTP. Services lançam essas variantes; o
 * `handleRoute` (lib/api.ts) as converte em resposta HTTP.
 *
 * Sem dependências externas de propósito — pode ser importado por qualquer
 * camada (services, repositories) sem arrastar auth/Sentry junto.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const NotFound = (msg = 'Recurso não encontrado') => new ApiError(404, msg)
export const Forbidden = (msg = 'Acesso negado') => new ApiError(403, msg)
export const Conflict = (msg = 'Conflito com o estado atual') => new ApiError(409, msg)
export const Unprocessable = (msg = 'Operação não permitida') => new ApiError(422, msg)
export const BadRequest = (msg = 'Requisição inválida') => new ApiError(400, msg)
