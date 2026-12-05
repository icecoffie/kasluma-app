import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  orderBy,
  limit,
  type Unsubscribe
} from 'firebase/firestore'
import { db, handleFirestoreError, OperationType } from '@/lib/firebase'
import type { Category, CategoryType } from '@/types'
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES } from '@/lib/defaultCategories'

export const useCategoriesStore = defineStore('categories', () => {
  const categories = ref<Category[]>([])
  const loading = ref(false)
  let unsub: Unsubscribe | null = null
  const seededUsers = new Set<string>()

  const expenseCategories = computed(() =>
    categories.value.filter((c) => c.type === 'expense').sort((a, b) => a.order - b.order)
  )

  const incomeCategories = computed(() =>
    categories.value.filter((c) => c.type === 'income').sort((a, b) => a.order - b.order)
  )

  const adminFeeCategory = computed(() =>
    categories.value.find((c) => c.name.toLowerCase() === 'biaya admin transfer')
  )

  function getById(id: string): Category | undefined {
    return categories.value.find((c) => c.id === id)
  }

  async function ensureSeeded(uid: string) {
    if (seededUsers.has(uid)) return
    const path = `users/${uid}/categories`
    const colRef = collection(db, 'users', uid, 'categories')
    try {
      const snap = await getDocs(query(colRef, limit(1)))
      if (!snap.empty) {
        seededUsers.add(uid)
        return
      }

      const batch = writeBatch(db)
      const allDefaults = [...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES]
      for (const item of allDefaults) {
        const newRef = doc(colRef)
        batch.set(newRef, item)
      }
      await batch.commit()
      seededUsers.add(uid)
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path)
    }
  }

  function subscribe(uid: string) {
    if (unsub) unsub()
    loading.value = true
    const path = `users/${uid}/categories`
    const q = query(collection(db, 'users', uid, 'categories'), orderBy('order', 'asc'), limit(100))
    unsub = onSnapshot(
      q,
      (snapshot) => {
        categories.value = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Category, 'id'>)
        }))
        loading.value = false
      },
      (error) => {
        loading.value = false
        handleFirestoreError(error, OperationType.LIST, path)
      }
    )
  }

  async function addCategory(
    uid: string,
    payload: { name: string; type: CategoryType; icon: string; color: string }
  ) {
    const path = `users/${uid}/categories`
    const nextOrder = categories.value.filter((c) => c.type === payload.type).length + 1
    try {
      await addDoc(collection(db, 'users', uid, 'categories'), {
        name: payload.name.trim().slice(0, 60),
        type: payload.type,
        icon: payload.icon.slice(0, 40),
        color: payload.color,
        isDefault: false,
        order: nextOrder
      })
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path)
    }
  }

  async function updateCategory(
    uid: string,
    id: string,
    updates: Partial<Pick<Category, 'name' | 'icon' | 'color'>>
  ) {
    const path = `users/${uid}/categories/${id}`
    const cleanUpdates = { ...updates }
    if (typeof cleanUpdates.name === 'string') {
      cleanUpdates.name = cleanUpdates.name.trim().slice(0, 60)
    }
    try {
      await updateDoc(doc(db, 'users', uid, 'categories', id), cleanUpdates)
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path)
    }
  }

  async function deleteCategory(uid: string, id: string) {
    const path = `users/${uid}/categories/${id}`
    try {
      await deleteDoc(doc(db, 'users', uid, 'categories', id))
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path)
    }
  }

  function reset() {
    if (unsub) {
      unsub()
      unsub = null
    }
    categories.value = []
  }

  return {
    categories,
    loading,
    expenseCategories,
    incomeCategories,
    adminFeeCategory,
    getById,
    ensureSeeded,
    subscribe,
    addCategory,
    updateCategory,
    deleteCategory,
    reset
  }
})
