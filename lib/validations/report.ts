import { z } from 'zod'

const booleanQueryParam = z.enum(['true', 'false']).transform(v => v === 'true')

export const reportMonthlyQuerySchema = z.object({
  month:   z.coerce.number().int().min(1).max(12).optional(),
  year:    z.coerce.number().int().min(2000).max(2100).optional(),
  compare: booleanQueryParam.optional().default('false'),
})

export const reportTrendQuerySchema = z.object({
  months: z.coerce.number().int().min(1).max(24).default(6),
})

export const reportExportQuerySchema = z.object({
  format: z.enum(['csv']).default('csv'),
  month:  z.coerce.number().int().min(1).max(12).optional(),
  year:   z.coerce.number().int().min(2000).max(2100).optional(),
})

export type ReportMonthlyQuery = z.infer<typeof reportMonthlyQuerySchema>
export type ReportTrendQuery   = z.infer<typeof reportTrendQuerySchema>
export type ReportExportQuery  = z.infer<typeof reportExportQuerySchema>
