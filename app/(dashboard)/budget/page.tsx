import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { auth } from '@/lib/auth'
import { BudgetClient } from '@/components/budget/budget-client'

export default async function BudgetPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-[var(--gray-400)]" />
      </div>
    }>
      <BudgetClient />
    </Suspense>
  )
}
