import axios from 'axios'
import { buildTimeline, getMockState, persistMockState } from './mockStore'

const BASE = import.meta.env.VITE_API_URL || '/api'
const ENV_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

/** Runtime fallback when the API is unreachable (demo safety). */
let runtimeMock = false

export function isUsingMock() {
  return ENV_MOCK || runtimeMock
}

export function setRuntimeMock(on) {
  runtimeMock = Boolean(on)
}

const api = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status
    if (status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }
    }
    const msg =
      err.response?.data?.message ||
      err.message ||
      (status === 403 ? 'Access denied' : 'Request failed')
    const e = new Error(msg)
    e.status = status
    e.data = err.response?.data
    return Promise.reject(e)
  }
)

function delay(ms = 400) {
  return new Promise((r) => setTimeout(r, ms))
}

function shouldUseMock() {
  return isUsingMock()
}

async function withNetworkFallback(fn, mockFn) {
  if (shouldUseMock()) {
    return mockFn()
  }
  try {
    return await fn()
  } catch (err) {
    const net =
      err.code === 'ERR_NETWORK' ||
      err.message?.includes('Network Error') ||
      err.message?.includes('ECONNREFUSED')
    if (net && !runtimeMock) {
      runtimeMock = true
      console.warn('[api] Backend unreachable — using mock data for this session.')
      return mockFn()
    }
    throw err
  }
}

function normalizeUser(u) {
  if (!u) return u
  return {
    id: u.id || u._id,
    name: u.name,
    email: u.email,
    role: u.role,
    companyId: u.companyId,
  }
}

function normalizeExpenseRow(raw) {
  if (!raw) return raw
  const date =
    typeof raw.date === 'string'
      ? raw.date.slice(0, 10)
      : raw.date?.toISOString?.().slice(0, 10) || String(raw.date)
  return {
    ...raw,
    id: raw.id || raw._id,
    date,
    employeeName: raw.employeeName || '—',
    timeline: raw.timeline || null,
    rejectComment: raw.rejectComment ?? null,
    awaitingMyAction: Boolean(raw.awaitingMyAction),
  }
}

/* ——— Mock implementations ——— */

function mockLogin(email, password) {
  const { users } = getMockState()
  const user = users.find((u) => u.email === email && u.password === password)
  if (!user) {
    const err = new Error('Invalid email or password')
    err.status = 401
    throw err
  }
  const token = `mock-jwt-${user.id}-${Date.now()}`
  return {
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  }
}

function mockGetExpenses(user) {
  const { expenses } = getMockState()
  if (user.role === 'employee') {
    return expenses.filter((e) => e.userId === user.id)
  }
  return expenses
}

function mockCreateExpense(user, payload) {
  const state = getMockState()
  const id = `e${Date.now()}`
  const expense = {
    id,
    userId: user.id,
    employeeName: user.name,
    amount: Number(payload.amount),
    currency: payload.currency,
    category: payload.category,
    description: payload.description,
    date: payload.date,
    status: 'pending',
    receiptDataUrl: payload.receiptDataUrl || null,
    timeline: buildTimeline('pending'),
    rejectComment: null,
    awaitingMyAction: false,
  }
  state.expenses = [expense, ...state.expenses]
  persistMockState(state)
  return expense
}

function mockGetPendingApprovals(_user) {
  const { expenses } = getMockState()
  return expenses.filter((e) => e.status === 'pending')
}

function mockApprove(id, _user) {
  const state = getMockState()
  const idx = state.expenses.findIndex((e) => e.id === id)
  if (idx === -1) {
    const err = new Error('Expense not found')
    err.status = 404
    throw err
  }
  state.expenses[idx] = {
    ...state.expenses[idx],
    status: 'approved',
    timeline: buildTimeline('approved'),
  }
  persistMockState(state)
  return state.expenses[idx]
}

function mockReject(id, comment, _user) {
  const state = getMockState()
  const idx = state.expenses.findIndex((e) => e.id === id)
  if (idx === -1) {
    const err = new Error('Expense not found')
    err.status = 404
    throw err
  }
  state.expenses[idx] = {
    ...state.expenses[idx],
    status: 'rejected',
    rejectComment: comment || null,
    timeline: buildTimeline('rejected'),
  }
  persistMockState(state)
  return state.expenses[idx]
}

function mockStats() {
  const { expenses } = getMockState()
  const total = expenses.reduce((sum, e) => sum + e.amount, 0)
  const pendingApprovals = expenses.filter((e) => e.status === 'pending').length
  const approvedCount = expenses.filter((e) => e.status === 'approved').length
  return { totalExpenses: total, pendingApprovals, approvedCount, expenseCount: expenses.length }
}

/* ——— API exports ——— */

export async function signupRequest(body) {
  if (shouldUseMock()) {
    await delay()
    throw new Error('Sign up requires the live API. Set VITE_USE_MOCK=false and start the backend.')
  }
  const { data } = await api.post('/auth/signup', body)
  return { token: data.token, user: normalizeUser(data.user) }
}

export async function loginRequest(email, password) {
  return withNetworkFallback(
    async () => {
      const { data } = await api.post('/auth/login', { email, password })
      return { token: data.token, user: normalizeUser(data.user) }
    },
    async () => {
      await delay()
      return mockLogin(email, password)
    }
  )
}

export async function fetchExpenses(user) {
  return withNetworkFallback(
    async () => {
      const { data } = await api.get('/expenses')
      return Array.isArray(data) ? data.map(normalizeExpenseRow) : []
    },
    async () => {
      await delay(300)
      return mockGetExpenses(user).map(normalizeExpenseRow)
    }
  )
}

export async function fetchPendingApprovals(user) {
  return withNetworkFallback(
    async () => {
      const list = await fetchExpenses(user)
      return list.filter((e) => e.status === 'pending' && e.awaitingMyAction)
    },
    async () => {
      await delay(300)
      return mockGetPendingApprovals(user).map(normalizeExpenseRow)
    }
  )
}

export async function createExpenseRequest(user, payload) {
  if (shouldUseMock()) {
    await delay()
    return mockCreateExpense(user, payload)
  }

  const form = new FormData()
  form.append('amount', String(payload.amount))
  form.append('currency', payload.currency)
  form.append('category', payload.category)
  form.append('description', payload.description || '')
  form.append('date', payload.date)

  if (payload.receiptFile instanceof File) {
    form.append('receipt', payload.receiptFile)
  }

  const { data } = await api.post('/expenses', form, {
    transformRequest: [
      (data, headers) => {
        if (data instanceof FormData) {
          delete headers['Content-Type']
        }
        return data
      },
    ],
  })
  return normalizeExpenseRow(data)
}

export async function approveExpenseRequest(expenseId, _user) {
  return withNetworkFallback(
    async () => {
      const { data } = await api.post(`/approvals/${expenseId}`, {
        action: 'approve',
        comments: '',
      })
      return data
    },
    async () => {
      await delay()
      return mockApprove(expenseId, _user)
    }
  )
}

export async function rejectExpenseRequest(expenseId, comment, _user) {
  return withNetworkFallback(
    async () => {
      const { data } = await api.post(`/approvals/${expenseId}`, {
        action: 'reject',
        comments: comment || '',
      })
      return data
    },
    async () => {
      await delay()
      return mockReject(expenseId, comment, _user)
    }
  )
}

export async function fetchDashboardStats(user) {
  return withNetworkFallback(
    async () => {
      const expenses = await fetchExpenses(user)
      const total = expenses.reduce((s, e) => s + (Number(e.convertedAmount) || Number(e.amount) || 0), 0)
      const pendingApprovals = expenses.filter((e) => e.status === 'pending').length
      const approvedCount = expenses.filter((e) => e.status === 'approved').length
      return {
        totalExpenses: total,
        pendingApprovals,
        approvedCount,
        expenseCount: expenses.length,
      }
    },
    async () => {
      await delay(200)
      return mockStats()
    }
  )
}

export { api }
