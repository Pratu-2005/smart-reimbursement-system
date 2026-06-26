const STORAGE_KEY = 'srs_mock_state_v1'

const defaultUsers = [
  { id: 'u1', email: 'admin@company.com', password: 'password', name: 'Alex Rivera', role: 'admin' },
  { id: 'u2', email: 'manager@company.com', password: 'password', name: 'Jordan Lee', role: 'manager' },
  { id: 'u3', email: 'employee@company.com', password: 'password', name: 'Sam Chen', role: 'employee' },
]

function buildTimeline(status) {
  const steps = [
    { key: 'employee', label: 'Employee' },
    { key: 'manager', label: 'Manager' },
    { key: 'finance', label: 'Finance' },
    { key: 'director', label: 'Director' },
  ]
  if (status === 'pending') {
    return steps.map((s, i) => ({
      ...s,
      state: i === 0 ? 'completed' : i === 1 ? 'current' : 'pending',
    }))
  }
  if (status === 'approved') {
    return steps.map((s) => ({ ...s, state: 'completed' }))
  }
  return [
    { key: 'employee', label: 'Employee', state: 'completed' },
    { key: 'manager', label: 'Manager', state: 'completed' },
    { key: 'finance', label: 'Finance', state: 'current' },
    { key: 'director', label: 'Director', state: 'pending' },
  ]
}

function seedExpenses() {
  return [
    {
      id: 'e1',
      userId: 'u3',
      employeeName: 'Sam Chen',
      amount: 124.5,
      currency: 'USD',
      category: 'Travel',
      description: 'Client visit — local transit',
      date: '2026-03-18',
      status: 'approved',
      receiptDataUrl: null,
      timeline: buildTimeline('approved'),
      rejectComment: null,
    },
    {
      id: 'e2',
      userId: 'u3',
      employeeName: 'Sam Chen',
      amount: 89,
      currency: 'USD',
      category: 'Meals',
      description: 'Team lunch',
      date: '2026-03-22',
      status: 'pending',
      receiptDataUrl: null,
      timeline: buildTimeline('pending'),
      rejectComment: null,
    },
    {
      id: 'e3',
      userId: 'u3',
      employeeName: 'Sam Chen',
      amount: 45,
      currency: 'EUR',
      category: 'Supplies',
      description: 'Notebook adapters',
      date: '2026-03-25',
      status: 'rejected',
      receiptDataUrl: null,
      timeline: buildTimeline('rejected'),
      rejectComment: 'Missing itemized receipt',
    },
  ]
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        users: parsed.users ?? defaultUsers,
        expenses: parsed.expenses ?? seedExpenses(),
      }
    }
  } catch {
    /* ignore */
  }
  return { users: defaultUsers, expenses: seedExpenses() }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function getMockState() {
  return loadState()
}

export function persistMockState(state) {
  saveState(state)
}

export { buildTimeline, defaultUsers, seedExpenses }
