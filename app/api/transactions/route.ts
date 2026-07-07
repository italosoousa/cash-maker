import { NextResponse } from 'next/server'
import { transactionSchema, transactionFiltersSchema } from '@/lib/validations/transaction'
import { transactionService } from '@/services/transaction.service'
import { handleRoute, requireUserId, parseBody } from '@/lib/api'
import { BadRequest } from '@/lib/errors'

export const GET = handleRoute(async (request: Request) => {
  const userId = await requireUserId()

  const { searchParams } = new URL(request.url)
  const parsed = transactionFiltersSchema.safeParse(Object.fromEntries(searchParams))
  if (!parsed.success) throw BadRequest(parsed.error.errors[0]?.message ?? 'Filtros inválidos')

  const result = await transactionService.getAll(userId, parsed.data)
  return NextResponse.json({ data: result })
})

export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const data = await parseBody(request, transactionSchema)

  const { transaction, budgetAlert } = await transactionService.create(userId, data)
  return NextResponse.json({ data: transaction, budgetAlert }, { status: 201 })
})
