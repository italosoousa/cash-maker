import { Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import { ReportsClient } from '@/components/reports/reports-client'

export default function ReportsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-[var(--gray-400)]" />
      </div>
    }>
      <ReportsClient />
    </Suspense>
  )
}
