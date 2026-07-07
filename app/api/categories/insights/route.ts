import type { NextRequest } from 'next/server'
import { dashboardService } from '@/services/dashboard.service'
import type { DashboardPeriod, DashboardView } from '@/services/dashboard.service'
import { handleRoute, requireUserId, ok } from '@/lib/api'

export const GET = handleRoute(async (req: NextRequest) => {
  const userId = await requireUserId()

  const { searchParams } = req.nextUrl
  const period = (searchParams.get('period') ?? 'month') as DashboardPeriod
  const view   = (searchParams.get('view')   ?? 'all')   as DashboardView

  return ok(await dashboardService.getCategoryInsights(userId, period, view))
})
