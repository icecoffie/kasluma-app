import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User
} from 'firebase/auth'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db, handleFirestoreError, OperationType } from '@/lib/firebase'
import type { CurrencyCode, UserProfile } from '@/types'
import { useCategoriesStore } from './categories'
import { useTransactionsStore } from './transactions'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const profile = ref<UserProfile | null>(null)
  const initialized = ref(false)
  const loading = ref(false)

  const isAuthenticated = computed(() => !!user.value)
  const needsOnboarding = computed(
    () => !!user.value && profile.value !== null && !profile.value.onboardingCompleted
  )

  let initPromise: Promise<void> | null = null

  function initAuth(): Promise<void> {
    if (initPromise) return initPromise
    initPromise = new Promise((resolve) => {
      onAuthStateChanged(auth, async (firebaseUser) => {
        user.value = firebaseUser
        if (firebaseUser) {
          try {
            await loadOrCreateProfile(firebaseUser)
            const catStore = useCategoriesStore()
            const txStore = useTransactionsStore()
            await catStore.ensureSeeded(firebaseUser.uid)
            catStore.subscribe(firebaseUser.uid)
            txStore.subscribe(firebaseUser.uid)
          } catch (error) {
            console.error(error)
          }
        } else {
          profile.value = null
          useCategoriesStore().reset()
          useTransactionsStore().reset()
        }
        initialized.value = true
        resolve()
      })
    })
    return initPromise
  }

  async function loadOrCreateProfile(firebaseUser: User) {
    const path = `users/${firebaseUser.uid}`
    const refDoc = doc(db, 'users', firebaseUser.uid)
    try {
      const snap = await getDoc(refDoc)
      if (snap.exists()) {
        profile.value = snap.data() as UserProfile
      } else {
        const freshProfile: UserProfile = {
          uid: firebaseUser.uid,
          name: (firebaseUser.email?.split('@')[0] || 'Pengguna').slice(0, 80),
          email: firebaseUser.email || '',
          avatar: '🌊',
          currency: 'IDR',
          monthlyBudget: 0,
          startingBalance: 0,
          onboardingCompleted: false,
          createdAt: Date.now()
        }
        await setDoc(refDoc, freshProfile)
        profile.value = freshProfile
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path)
    }
  }

  async function register(name: string, email: string, password: string) {
    loading.value = true
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      const freshProfile: UserProfile = {
        uid: cred.user.uid,
        name: name.trim().slice(0, 80),
        email: (cred.user.email || email).slice(0, 200),
        avatar: '🌊',
        currency: 'IDR',
        monthlyBudget: 0,
        startingBalance: 0,
        onboardingCompleted: false,
        createdAt: Date.now()
      }
      const path = `users/${cred.user.uid}`
      try {
        await setDoc(doc(db, 'users', cred.user.uid), freshProfile)
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path)
      }
      profile.value = freshProfile
      user.value = cred.user
      await useCategoriesStore().ensureSeeded(cred.user.uid)
    } finally {
      loading.value = false
    }
  }

  async function login(email: string, password: string) {
    loading.value = true
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      user.value = cred.user
      await loadOrCreateProfile(cred.user)
      await useCategoriesStore().ensureSeeded(cred.user.uid)
    } finally {
      loading.value = false
    }
  }

  async function completeOnboarding(payload: {
    currency: CurrencyCode
    startingBalance: number
    monthlyBudget: number
  }) {
    if (!user.value) return
    const path = `users/${user.value.uid}`
    const refDoc = doc(db, 'users', user.value.uid)
    const updates = {
      currency: payload.currency,
      startingBalance: Math.max(0, payload.startingBalance),
      monthlyBudget: Math.max(0, payload.monthlyBudget),
      onboardingCompleted: true
    }
    try {
      await updateDoc(refDoc, updates)
      if (profile.value) {
        profile.value = { ...profile.value, ...updates }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path)
    }
  }

  async function updateProfileData(
    updates: Partial<Pick<UserProfile, 'name' | 'avatar' | 'currency' | 'monthlyBudget' | 'startingBalance'>>
  ) {
    if (!user.value) return
    const path = `users/${user.value.uid}`
    const cleanUpdates = { ...updates }
    if (typeof cleanUpdates.name === 'string') {
      cleanUpdates.name = cleanUpdates.name.trim().slice(0, 80) || 'Pengguna'
    }
    if (typeof cleanUpdates.monthlyBudget === 'number') {
      cleanUpdates.monthlyBudget = Math.max(0, cleanUpdates.monthlyBudget)
    }
    if (typeof cleanUpdates.startingBalance === 'number') {
      cleanUpdates.startingBalance = Math.max(0, cleanUpdates.startingBalance)
    }
    try {
      await updateDoc(doc(db, 'users', user.value.uid), cleanUpdates)
      if (profile.value) {
        profile.value = { ...profile.value, ...cleanUpdates }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path)
    }
  }

  async function logout() {
    await signOut(auth)
    profile.value = null
    user.value = null
  }

  return {
    user,
    profile,
    initialized,
    loading,
    isAuthenticated,
    needsOnboarding,
    initAuth,
    register,
    login,
    completeOnboarding,
    updateProfileData,
    logout
  }
})
