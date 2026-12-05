import type { AiChatMessage, AiFinancialContext } from '@/types'

export interface AiProvider {
  generateReply(prompt: string, context: AiFinancialContext): Promise<AiChatMessage>
}

export class LocalFinancialAiProvider implements AiProvider {
  async generateReply(prompt: string, ctx: AiFinancialContext): Promise<AiChatMessage> {
    await new Promise((resolve) => setTimeout(resolve, 350))
    const q = prompt.toLowerCase()
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const budgetPct = ctx.monthlyBudget > 0 ? Math.round((ctx.totalExpense / ctx.monthlyBudget) * 100) : 0

    if (q.includes('anggaran') || q.includes('budget') || q.includes('perencana')) {
      const remaining = Math.max(ctx.monthlyBudget - ctx.totalExpense, 0)
      const statusText =
        ctx.monthlyBudget <= 0
          ? 'Anda belum mengatur anggaran bulanan. Buka Pengaturan untuk menentukan batas belanja bulanan.'
          : budgetPct >= 100
            ? `Anggaran bulan ini sudah terlampaui (${budgetPct}%). Total pengeluaran ${ctx.formatMoney(ctx.totalExpense)} dari batas ${ctx.formatMoney(ctx.monthlyBudget)}.`
            : `Anggaran Anda terpakai ${budgetPct}%. Sisa ruang aman bulan ini adalah ${ctx.formatMoney(remaining)}.`

      const top4 = ctx.topCategories.slice(0, 4)
      return {
        id,
        role: 'assistant',
        timestamp: Date.now(),
        text: `${statusText} Prioritaskan evaluasi pada pos terbesar Anda agar arus kas tetap sehat hingga akhir bulan.`,
        chart:
          top4.length > 0
            ? {
                kind: 'donut',
                title: 'Alokasi Pengeluaran Terbesar',
                labels: top4.map((c) => c.name),
                values: top4.map((c) => c.amount),
                colors: top4.map((c) => c.color)
              }
            : undefined
      }
    }

    if (q.includes('target') || q.includes('tabung') || q.includes('goal') || q.includes('hemat')) {
      const net = ctx.totalIncome - ctx.totalExpense
      const targetMsg =
        net > 0
          ? `Surplus bulan ini mencapai ${ctx.formatMoney(net)} dengan rasio tabungan ${ctx.savingsRate.toFixed(1)}%.`
          : `Pengeluaran bulan ini melebihi pemasukan sebesar ${ctx.formatMoney(Math.abs(net))}.`

      return {
        id,
        role: 'assistant',
        timestamp: Date.now(),
        text: `${targetMsg} Rekomendasi ideal: sisihkan minimal 20% dari pemasukan (${ctx.formatMoney(ctx.totalIncome * 0.2)}) di awal bulan ke pos tabungan.`,
        chart: {
          kind: 'bar',
          title: 'Tren Pengeluaran 7 Hari Terakhir',
          labels: ctx.weeklySpending.map((w) => w.label),
          values: ctx.weeklySpending.map((w) => w.amount),
          colors: ctx.weeklySpending.map(() => '#0ea5e9')
        }
      }
    }

    if (q.includes('wawasan') || q.includes('analisis') || q.includes('pengeluaran') || q.includes('boros')) {
      const top = ctx.topCategories[0]
      if (!top) {
        return {
          id,
          role: 'assistant',
          timestamp: Date.now(),
          text: 'Belum ada data pengeluaran yang cukup bulan ini. Mulai catat transaksi lewat tombol + untuk melihat pola belanja Anda.'
        }
      }
      return {
        id,
        role: 'assistant',
        timestamp: Date.now(),
        text: `Kategori terbesar bulan ini adalah "${top.name}" sebesar ${ctx.formatMoney(top.amount)} (${top.percent.toFixed(1)}% dari total pengeluaran). Total pemasukan tercatat ${ctx.formatMoney(ctx.totalIncome)} dan pengeluaran ${ctx.formatMoney(ctx.totalExpense)}.`,
        chart: {
          kind: 'donut',
          title: 'Distribusi Kategori Bulan Ini',
          labels: ctx.topCategories.slice(0, 5).map((c) => c.name),
          values: ctx.topCategories.slice(0, 5).map((c) => c.amount),
          colors: ctx.topCategories.slice(0, 5).map((c) => c.color)
        }
      }
    }

    const topCat = ctx.topCategories[0]
    const insightSnippet = topCat
      ? `Pos terbesar saat ini adalah ${topCat.name} (${ctx.formatMoney(topCat.amount)}).`
      : 'Belum ada catatan pengeluaran bulan ini.'

    return {
      id,
      role: 'assistant',
      timestamp: Date.now(),
      text: `Ringkasan cepat: Saldo Anda ${ctx.formatMoney(ctx.balance)}, rasio tabungan ${ctx.savingsRate.toFixed(1)}%, dan pemakaian anggaran ${budgetPct}%. ${insightSnippet} Pilih chip saran di atas untuk analisis lebih mendalam.`,
      chart:
        ctx.weeklySpending.some((d) => d.amount > 0)
          ? {
              kind: 'bar',
              title: 'Aktivitas Pengeluaran Mingguan',
              labels: ctx.weeklySpending.map((w) => w.label),
              values: ctx.weeklySpending.map((w) => w.amount),
              colors: ctx.weeklySpending.map(() => '#0284c7')
            }
          : undefined
    }
  }
}

export const aiEngine: AiProvider = new LocalFinancialAiProvider()

export function generateDashboardInsight(ctx: AiFinancialContext): string {
  if (ctx.totalExpense === 0 && ctx.totalIncome === 0) {
    return 'Mulai catat pemasukan dan pengeluaran pertamamu agar asisten AI bisa memberi analisis cerdas.'
  }
  const budgetPct = ctx.monthlyBudget > 0 ? Math.round((ctx.totalExpense / ctx.monthlyBudget) * 100) : 0
  if (ctx.monthlyBudget > 0 && budgetPct >= 100) {
    return `Waspada! Pengeluaran telah mencapai ${budgetPct}% dari anggaran bulanan. Tahan transaksi non-esensial.`
  }
  if (ctx.monthlyBudget > 0 && budgetPct >= 80) {
    return `Anggaran tersisa ${100 - budgetPct}%. Kendalikan pos ${ctx.topCategories[0]?.name ?? 'belanja'} minggu ini.`
  }
  if (ctx.topCategories.length > 0) {
    const top = ctx.topCategories[0]
    return `${top.name} mendominasi ${top.percent.toFixed(0)}% pengeluaran (${ctx.formatMoney(top.amount)}). Rasio tabungan Anda ${ctx.savingsRate.toFixed(0)}%.`
  }
  return `Arus kas terlihat sehat dengan rasio tabungan ${ctx.savingsRate.toFixed(0)}% bulan ini.`
}
