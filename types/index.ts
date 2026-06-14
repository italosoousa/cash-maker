import type { TransactionType, TransactionSource, Frequency, AccountType } from '@prisma/client'

export type { TransactionType, TransactionSource, Frequency, AccountType }

export interface UserSession {
  id: string
  name: string
  email: string
}

export interface CategoryData {
  id: string
  name: string
  icon: string
  color: string
  isDefault: boolean
  userId: string
  _count?: { transactions: number }
}

export interface TransactionData {
  id: string
  type: TransactionType
  amount: number
  description: string
  date: string
  notes?: string | null
  source: TransactionSource
  deletedAt?: string | null
  categoryId: string | null
  category?: CategoryData | null
  accountId?: string | null
  toAccountId?: string | null
  account?: AccountSummary | null
  toAccount?: AccountSummary | null
  userId: string
  createdAt: string
}

export interface FixedExpenseData {
  id: string
  name: string
  amount: number
  type: TransactionType
  frequency: Frequency
  startDate: string
  endDate?: string | null
  isActive: boolean
  nextDueDate: string
  notes?: string | null
  categoryId: string
  category?: CategoryData
}

export interface DashboardSummary {
  balance: number
  income: number
  expense: number
  incomeVariation: number
  expenseVariation: number
  recentTransactions: TransactionData[]
  categoryBreakdown: CategoryBreakdown[]
  monthlyEvolution: MonthlyPoint[]
}

export interface CategoryBreakdown {
  categoryId: string
  name: string
  icon: string
  color: string
  total: number
  percentage: number
}

export interface MonthlyPoint {
  month: string
  income: number
  expense: number
}

export type ApiResponse<T> =
  | { data: T; error: null }
  | { data: null; error: string }

export type Period = 'today' | 'week' | 'month' | 'year'

// ─── Relatórios (specs/004-monthly-reports-export) ────────────────────────

export interface MetricWithComparison {
  value: number
  previousValue: number | null
  change: number | null
}

export interface CategorySummary {
  categoryId: string
  name: string
  icon: string
  color: string
  total: number
  percentage: number
  transactionCount: number
  averageTicket: number
}

export interface TopExpense {
  id: string
  description: string
  amount: number
  date: string
  categoryName: string
  categoryColor: string
}

export interface MonthlyReport {
  month: number
  year: number
  totalIncome: MetricWithComparison
  totalExpense: MetricWithComparison
  balance: MetricWithComparison
  savingsRate: MetricWithComparison | null
  topCategories: CategorySummary[]
  topExpenses: TopExpense[]
  isEmpty: boolean
}

export interface TrendPoint {
  month: number
  year: number
  label: string
  income: number
  expense: number
  balance: number
}

export interface ExportRow {
  data: string
  descricao: string
  categoria: string
  tipo: string
  valor: string
  origem: string
}

// ─── Orçamento (specs/005-budget-by-category) ─────────────────────────────

// Item de categoria COM orçamento definido no período
export interface BudgetOverviewItem {
  budgetId: string
  categoryId: string
  categoryName: string
  categoryIcon: string
  categoryColor: string
  amount: number        // limite definido (Budget.amount)
  spent: number         // gasto real no período
  percentage: number    // (spent / amount) * 100, arredondado
  remaining: number     // amount - spent (pode ser negativo se excedido)
  status: BudgetStatus  // 'ok' | 'warning' | 'exceeded'
}

// Item de categoria SEM orçamento definido no período
export interface NoBudgetCategoryItem {
  categoryId: string
  categoryName: string
  categoryIcon: string
  categoryColor: string
  spent: number         // gasto real no período
}

// Resumo geral do período (FR-007)
export interface BudgetSummary {
  totalBudgeted: number // soma de amount de todas as categorias orçadas
  totalSpent: number    // soma do gasto real de TODAS as categorias com despesas
}

// Resposta de GET /api/budget
export interface BudgetOverviewResponse {
  month: number
  year: number
  budgeted: BudgetOverviewItem[]
  noBudget: NoBudgetCategoryItem[]
  summary: BudgetSummary
}

// Estado visual da barra de progresso (FR-004)
export type BudgetStatus = 'ok' | 'warning' | 'exceeded'
//  'ok'       → 0–79%   → var(--status-income)
//  'warning'  → 80–99%  → var(--status-warn)
//  'exceeded' → >=100%  → var(--status-expense)

// Payload de POST /api/budget (criar/editar)
export interface BudgetUpsertInput {
  categoryId: string
  amount: number
  month: number
  year: number
}

// Resultado de POST /api/budget/replicate
export interface BudgetReplicateResult {
  replicated: number // quantidade de orçamentos criados
}

// Alerta retornado por transaction create/update quando aplicável (FR-011/FR-012)
export interface BudgetAlert {
  categoryId: string
  categoryName: string
  amount: number
  spent: number
  percentage: number
  status: 'warning' | 'exceeded'
}

// ─── Contas e Patrimônio Líquido (specs/007-accounts-net-worth) ───────────

// Referência reduzida de conta, usada em TransactionData.account/toAccount
export interface AccountSummary {
  id: string
  name: string
  type: AccountType
  color: string | null
}

export interface AccountData {
  id: string
  name: string
  type: AccountType
  color: string | null
  isActive: boolean
  balance: number
  creditLimit: number | null
  availableLimit: number | null
}

// Resumo de patrimônio líquido (FR-007)
export interface NetWorthSummary {
  assets: number
  liabilities: number
  netWorth: number
}

// Item do histórico de evolução do patrimônio líquido (US3)
export interface NetWorthSnapshotData {
  month: number
  year: number
  assets: number
  liabilities: number
  netWorth: number
}
