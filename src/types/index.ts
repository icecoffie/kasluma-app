export type CurrencyCode =
  | 'IDR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'SGD'
  | 'MYR'
  | 'JPY'
  | 'AUD'
  | 'SAR'

export interface CurrencyMeta {
  code: CurrencyCode
  name: string
  symbol: string
  flag: string
  locale: string
  decimals: number
  quickAmounts: number[]
  defaultAdminFee: number
}

export interface UserProfile {
  uid: string
  name: string
  email: string
  avatar: string
  currency: CurrencyCode
  monthlyBudget: number
  startingBalance: number
  onboardingCompleted: boolean
  createdAt: number
}

export type CategoryType = 'expense' | 'income'

export interface Category {
  id: string
  name: string
  type: CategoryType
  icon: string
  color: string
  isDefault: boolean
  order: number
}

export type TransactionType = 'expense' | 'income' | 'transfer'

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  categoryId: string
  note: string
  date: number
  createdAt: number
  linkedAdminFeeId?: string
}

export interface AiChartPayload {
  kind: 'donut' | 'bar'
  title: string
  labels: string[]
  values: number[]
  colors: string[]
}

export interface AiChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  timestamp: number
  chart?: AiChartPayload
}

export interface AiFinancialContext {
  currency: CurrencyCode
  monthlyBudget: number
  totalIncome: number
  totalExpense: number
  balance: number
  savingsRate: number
  topCategories: Array<{ name: string; amount: number; color: string; percent: number }>
  weeklySpending: Array<{ label: string; amount: number }>
  formatMoney: (value: number) => string
}
