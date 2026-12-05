import type { Category } from '@/types'

export const DEFAULT_EXPENSE_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: 'Belanja Bulanan', type: 'expense', icon: 'ShoppingCart', color: '#0284c7', isDefault: true, order: 1 },
  { name: 'Makan & Minum', type: 'expense', icon: 'Utensils', color: '#f97316', isDefault: true, order: 2 },
  { name: 'Jajan', type: 'expense', icon: 'Coffee', color: '#f43f5e', isDefault: true, order: 3 },
  { name: 'Shopping', type: 'expense', icon: 'ShoppingBag', color: '#0ea5e9', isDefault: true, order: 4 },
  { name: 'Transport', type: 'expense', icon: 'Car', color: '#06b6d4', isDefault: true, order: 5 },
  { name: 'Tagihan', type: 'expense', icon: 'Receipt', color: '#ef4444', isDefault: true, order: 6 },
  { name: 'Biaya Admin Transfer', type: 'expense', icon: 'ArrowLeftRight', color: '#64748b', isDefault: true, order: 7 },
  { name: 'Langganan', type: 'expense', icon: 'Repeat', color: '#2563eb', isDefault: true, order: 8 },
  { name: 'Kesehatan', type: 'expense', icon: 'HeartPulse', color: '#10b981', isDefault: true, order: 9 },
  { name: 'Pendidikan', type: 'expense', icon: 'GraduationCap', color: '#0369a1', isDefault: true, order: 10 },
  { name: 'Hiburan', type: 'expense', icon: 'Gamepad2', color: '#38bdf8', isDefault: true, order: 11 },
  { name: 'Donasi', type: 'expense', icon: 'HeartHandshake', color: '#14b8a6', isDefault: true, order: 12 },
  { name: 'Lainnya', type: 'expense', icon: 'MoreHorizontal', color: '#78716c', isDefault: true, order: 13 }
]

export const DEFAULT_INCOME_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: 'Gaji', type: 'income', icon: 'Wallet', color: '#10b981', isDefault: true, order: 1 },
  { name: 'Bonus', type: 'income', icon: 'Sparkles', color: '#0ea5e9', isDefault: true, order: 2 },
  { name: 'Freelance', type: 'income', icon: 'Laptop', color: '#0284c7', isDefault: true, order: 3 },
  { name: 'Hadiah', type: 'income', icon: 'Gift', color: '#f59e0b', isDefault: true, order: 4 },
  { name: 'Lainnya', type: 'income', icon: 'MoreHorizontal', color: '#64748b', isDefault: true, order: 5 }
]

export const ICON_OPTIONS = [
  'ShoppingCart',
  'Utensils',
  'Coffee',
  'ShoppingBag',
  'Car',
  'Receipt',
  'ArrowLeftRight',
  'Repeat',
  'HeartPulse',
  'GraduationCap',
  'Gamepad2',
  'HeartHandshake',
  'Wallet',
  'Sparkles',
  'Laptop',
  'Gift',
  'Home',
  'Smartphone',
  'Plane',
  'Music',
  'Dumbbell',
  'PiggyBank',
  'MoreHorizontal'
]

export const COLOR_OPTIONS = [
  '#0ea5e9',
  '#0284c7',
  '#2563eb',
  '#06b6d4',
  '#10b981',
  '#14b8a6',
  '#f59e0b',
  '#f97316',
  '#ef4444',
  '#64748b'
]
