import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  collection,
  doc,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  type Unsubscribe
} from 'firebase/firestore'
import { db, handleFirestoreError, OperationType } from '@/lib/firebase'
import type { Transaction, TransactionType } from '@/types'
import { useAuthStore } from './auth'
import { useCategoriesStore } from './categories'

export const useTransactionsStore = defineStore('transactions', () => {
  const transactions = ref<Transaction[]>([])
  const loading = ref(false)
  let unsub: Unsubscribe | null = null

  const totalBalance = computed(() => {
    const authStore = useAuthStore()
    const base = authStore.profile?.startingBalance ?? 0
    return transactions.value.reduce((acc, tx) => {
      if (tx.type === 'income') return acc + tx.amount
      if (tx.type === 'expense') return acc - tx.amount
      return acc
    }, base)
  })

  function subscribe(uid: string) {
    if (unsub) unsub()
    loading.value = true
    const path = `users/${uid}/transactions`
    const q = query(collection(db, 'users', uid, 'transactions'), orderBy('date', 'desc'), limit(500))
    unsub = onSnapshot(
      q,
      (snapshot) => {
        transactions.value = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Transaction, 'id'>)
        }))
        loading.value = false
      },
      (error) => {
        loading.value = false
        handleFirestoreError(error, OperationType.LIST, path)
      }
    )
  }

  async function addTransaction(
    uid: string,
    payload: {
      type: TransactionType
      amount: number
      categoryId: string
      note: string
      date: number
      addAdminFee?: boolean
      adminFeeAmount?: number
    }
  ) {
    const path = `users/${uid}/transactions`
    const colRef = collection(db, 'users', uid, 'transactions')
    const cleanNote = payload.note.trim().slice(0, 240)
    try {
      const mainDoc = await addDoc(colRef, {
        type: payload.type,
        amount: payload.amount,
        categoryId: payload.categoryId,
        note: cleanNote,
        date: payload.date,
        createdAt: Date.now()
      })

      if (payload.addAdminFee && payload.adminFeeAmount && payload.adminFeeAmount > 0) {
        const catStore = useCategoriesStore()
        const adminCat = catStore.adminFeeCategory ?? catStore.expenseCategories[0]
        if (adminCat) {
          const feeDoc = await addDoc(colRef, {
            type: 'expense',
            amount: payload.adminFeeAmount,
            categoryId: adminCat.id,
            note: (cleanNote ? `Biaya admin: ${cleanNote}` : 'Biaya admin transfer').slice(0, 240),
            date: payload.date,
            createdAt: Date.now() + 1,
            linkedAdminFeeId: mainDoc.id
          })
          await updateDoc(mainDoc, { linkedAdminFeeId: feeDoc.id })
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path)
    }
  }

  async function updateTransaction(
    uid: string,
    id: string,
    updates: Partial<Pick<Transaction, 'type' | 'amount' | 'categoryId' | 'note' | 'date'>>
  ) {
    const path = `users/${uid}/transactions/${id}`
    const cleanUpdates = { ...updates }
    if (typeof cleanUpdates.note === 'string') {
      cleanUpdates.note = cleanUpdates.note.trim().slice(0, 240)
    }
    try {
      await updateDoc(doc(db, 'users', uid, 'transactions', id), cleanUpdates)
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path)
    }
  }

  async function deleteTransaction(uid: string, id: string) {
    const path = `users/${uid}/transactions/${id}`
    try {
      await deleteDoc(doc(db, 'users', uid, 'transactions', id))
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path)
    }
  }

  function getMonthTransactions(year: number, month: number): Transaction[] {
    return transactions.value.filter((tx) => {
      const d = new Date(tx.date)
      return d.getFullYear() === year && d.getMonth() === month
    })
  }

  function reset() {
    if (unsub) {
      unsub()
      unsub = null
    }
    transactions.value = []
  }

  return {
    transactions,
    loading,
    totalBalance,
    subscribe,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    getMonthTransactions,
    reset
  }
})
