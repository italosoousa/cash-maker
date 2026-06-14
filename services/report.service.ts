import { reportRepository } from '@/repositories/report.repository'
import { toCsv } from '@/lib/csv'
import { currentMonthYearBRT, formatDate, getPeriodRangeUTC, getPreviousMonthYear, monthLabelBRT, percentageChange } from '@/lib/utils'
import type { MetricWithComparison, MonthlyReport, TrendPoint, ExportRow } from '@/types'
import type { TransactionSource } from '@prisma/client'

function metric(value: number, previousValue: number | null): MetricWithComparison {
  if (previousValue === null) return { value, previousValue: null, change: null }
  if (previousValue === 0) return { value, previousValue, change: value === 0 ? 0 : null }
  return { value, previousValue, change: percentageChange(value, previousValue) }
}

function savingsRateValue(income: number, expense: number): number | null {
  return income > 0 ? ((income - expense) / income) * 100 : null
}

function formatAmountPtBR(value: number): string {
  return value.toFixed(2).replace('.', ',')
}

function formatSource(source: TransactionSource, bank: string | null): string {
  if (source === 'MANUAL') return 'Manual'
  if (source === 'AUTO') return 'Automático'
  const bankLabel = bank ? bank.charAt(0).toUpperCase() + bank.slice(1) : ''
  return bankLabel ? `Importação (${bankLabel})` : 'Importação'
}

export const reportService = {
  async getMonthlyReport(userId: string, month: number, year: number, compare = false): Promise<MonthlyReport> {
    const { start, end } = getPeriodRangeUTC(month, year)

    const [totals, topCategories, topExpenses] = await Promise.all([
      reportRepository.getTotalsByType(userId, start, end),
      reportRepository.getCategorySummaries(userId, start, end),
      reportRepository.getTopExpenses(userId, start, end),
    ])

    const balance = totals.income - totals.expense
    const rateValue = savingsRateValue(totals.income, totals.expense)

    let previous: { income: number; expense: number } | null = null
    if (compare) {
      const prev = getPreviousMonthYear(month, year)
      previous = await reportRepository.getMonthlyTotals(userId, prev.month, prev.year)
    }

    const previousBalance = previous ? previous.income - previous.expense : null
    const previousRate = previous ? savingsRateValue(previous.income, previous.expense) : null

    return {
      month,
      year,
      totalIncome:  metric(totals.income,  previous?.income  ?? null),
      totalExpense: metric(totals.expense, previous?.expense ?? null),
      balance:      metric(balance, previousBalance),
      savingsRate:  rateValue === null ? null : metric(rateValue, previousRate),
      topCategories,
      topExpenses,
      isEmpty: totals.income === 0 && totals.expense === 0,
    }
  },

  async getTrend(userId: string, months: number): Promise<TrendPoint[]> {
    const { month: currentMonth, year: currentYear } = currentMonthYearBRT()

    const points: { month: number; year: number }[] = []
    for (let i = months - 1; i >= 0; i--) {
      let month = currentMonth - i
      let year  = currentYear
      while (month <= 0) {
        month += 12
        year  -= 1
      }
      points.push({ month, year })
    }

    const totals = await Promise.all(
      points.map(p => reportRepository.getMonthlyTotals(userId, p.month, p.year)),
    )

    return points.map((p, i) => ({
      month:   p.month,
      year:    p.year,
      label:   monthLabelBRT(p.month, p.year),
      income:  totals[i].income,
      expense: totals[i].expense,
      balance: totals[i].income - totals[i].expense,
    }))
  },

  async exportTransactions(userId: string, month: number, year: number): Promise<string> {
    const { start, end } = getPeriodRangeUTC(month, year)
    const transactions = await reportRepository.findTransactionsForExport(userId, start, end)

    const rows: ExportRow[] = transactions.map(t => ({
      data:      formatDate(t.date),
      descricao: t.description,
      categoria: t.category?.name ?? 'Outros',
      tipo:      t.type === 'INCOME' ? 'Receita' : 'Despesa',
      valor:     formatAmountPtBR(Number(t.amount)),
      origem:    formatSource(t.source, t.bank),
    }))

    return toCsv(rows, [
      { key: 'data',      header: 'Data' },
      { key: 'descricao', header: 'Descrição' },
      { key: 'categoria', header: 'Categoria' },
      { key: 'tipo',      header: 'Tipo' },
      { key: 'valor',     header: 'Valor' },
      { key: 'origem',    header: 'Origem' },
    ])
  },
}
