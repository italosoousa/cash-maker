import type { ImportType } from '@/lib/importar/types'
import { importService } from '@/services/import.service'
import { handleRoute, requireUserId, ok } from '@/lib/api'
import { BadRequest } from '@/lib/errors'

/**
 * POST /api/importar/preview
 *
 * Body: multipart/form-data
 *   file       — arquivo CSV
 *   bank       — id do banco (ex: "nubank")
 *   importType — "fatura" | "extrato"
 *
 * Retorna o preview com transações parseadas e categorias resolvidas.
 */
export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()

  const formData = await request.formData().catch(() => {
    throw BadRequest('Envio inválido')
  })

  const file       = formData.get('file') as File | null
  const bank       = formData.get('bank') as string | null
  const importType = formData.get('importType') as ImportType | null

  if (!file || !bank || !importType) {
    throw BadRequest('Campos obrigatórios: file, bank, importType')
  }
  if (!file.name.endsWith('.csv')) {
    throw BadRequest('Apenas arquivos .csv são aceitos')
  }

  const csvText = await file.text()
  return ok(await importService.preview(userId, { bank, importType, csvText }))
})
