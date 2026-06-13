// ── Configuração centralizada dos bancos suportados na importação ───────────
//
// Fonte única de verdade para a tela /importar: cada banco tem `available`
// indicando se já existe parser correspondente em `lib/importar/parsers/`
// e tratamento em `app/api/importar/preview/route.ts`. Para liberar um novo
// banco, basta alterar `available: false` para `available: true` aqui — a
// UI (badge "Em breve", opacidade, bloqueio de seleção e de avanço) reage
// automaticamente, sem alterações em `page.tsx`.

export interface BankConfig {
  id:          string
  name:        string
  description: string
  brand:       string        // cor principal
  accent:      string        // cor secundária / destaque
  logo:        string        // caminho da imagem em /public
  available:   boolean        // true = parser implementado e selecionável; false = "Em breve"
}

export const BANKS: BankConfig[] = [
  {
    id:          'nubank',
    name:        'Nubank',
    description: 'Extrato em CSV',
    brand:       '#820AD1',
    accent:      '#B66AE8',
    logo:        '/banks/nubank.jpg',
    available:   true,
  },
  {
    id:          'banco-do-brasil',
    name:        'Banco do Brasil',
    description: 'Extrato em CSV / OFX',
    brand:       '#006BB6',
    accent:      '#FECE00',
    logo:        '/banks/banco-do-brasil.png',
    available:   false,
  },
  {
    id:          'picpay',
    name:        'PicPay',
    description: 'Extrato em CSV',
    brand:       '#21C25E',
    accent:      '#16A34A',
    logo:        '/banks/picpay.png',
    available:   false,
  },
  {
    id:          'bradesco',
    name:        'Bradesco',
    description: 'Extrato em CSV / OFX',
    brand:       '#CC092F',
    accent:      '#F43F5E',
    logo:        '/banks/bradesco.png',
    available:   false,
  },
  {
    id:          'santander',
    name:        'Santander',
    description: 'Extrato em CSV / OFX',
    brand:       '#EC0000',
    accent:      '#FF4444',
    logo:        '/banks/santander.png',
    available:   false,
  },
  {
    id:          'c6',
    name:        'C6 Bank',
    description: 'Extrato em CSV',
    brand:       '#1A1A1A',
    accent:      '#F5B100',
    logo:        '/banks/c6.png',
    available:   false,
  },
  {
    id:          'caixa',
    name:        'Caixa Econômica',
    description: 'Extrato em CSV / OFX',
    brand:       '#0070AE',
    accent:      '#F37100',
    logo:        '/banks/caixa.jpg',
    available:   false,
  },
  {
    id:          'inter',
    name:        'Banco Inter',
    description: 'Extrato em CSV / OFX',
    brand:       '#FF7A00',
    accent:      '#FF9E40',
    logo:        '/banks/inter.jpeg',
    available:   false,
  },
]

export function getBank(id: string): BankConfig | undefined {
  return BANKS.find(bank => bank.id === id)
}
