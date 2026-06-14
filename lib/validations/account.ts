import { z } from 'zod'
import { AccountType } from '@prisma/client'

export const accountSchema = z.object({
  name:        z.string().min(1, 'Nome obrigatório').max(80, 'Nome muito longo'),
  type:        z.nativeEnum(AccountType, { errorMap: () => ({ message: 'Tipo de conta inválido' }) }),
  balance:     z.number({ invalid_type_error: 'Saldo inválido' }).default(0),
  creditLimit: z.number({ invalid_type_error: 'Limite inválido' }).min(0, 'Limite deve ser positivo').nullable().optional(),
  color:       z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor inválida').nullable().optional(),
})

export const accountUpdateSchema = accountSchema.partial().extend({
  isActive: z.boolean().optional(),
})

export type AccountInput       = z.infer<typeof accountSchema>
export type AccountUpdateInput = z.infer<typeof accountUpdateSchema>
