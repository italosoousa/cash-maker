import { NextResponse } from 'next/server'
import { updateTransactionSchema } from '@/lib/validations/transaction'
import { transactionService } from '@/services/transaction.service'
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

type Params = { params: Promise<{ id: string }> }

export const PATCH = handleRoute(async (request: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params
  const data = await parseBody(request, updateTransactionSchema)

  const { transaction, budgetAlert } = await transactionService.update(userId, id, data)
  return NextResponse.json({ data: transaction, budgetAlert })
})

export const DELETE = handleRoute(async (_: Request, { params }: Params) => {
  const userId = await requireUserId()
  const { id } = await params

  await transactionService.delete(userId, id)
  return ok({ success: true })
})
