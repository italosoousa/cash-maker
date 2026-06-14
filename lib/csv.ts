const BOM = '﻿'

function escapeField(value: string): string {
  if (/[;"\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function toCsv<T>(
  rows: T[],
  columns: { key: keyof T; header: string }[],
): string {
  const header = columns.map(c => escapeField(c.header)).join(';')
  const lines  = rows.map(row => columns.map(c => escapeField(String(row[c.key]))).join(';'))
  return BOM + [header, ...lines].join('\r\n')
}
