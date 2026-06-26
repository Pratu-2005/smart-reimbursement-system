import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Filter, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { fetchExpenses } from '../services/api'
import ExpenseCard from '../components/ExpenseCard'

const FILTERS = ['all', 'pending', 'approved', 'rejected']

export default function ExpenseHistory() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('all')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const data = await fetchExpenses(user)
        if (!cancelled) setList(data)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user, pathname])

  const filtered = useMemo(() => {
    if (status === 'all') return list
    return list.filter((e) => e.status === status)
  }, [list, status])

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Expense history</h2>
          <p className="mt-1 text-slate-600">
            {user.role === 'employee' ? 'Your submitted claims.' : 'All organization claims.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {FILTERS.map((f) => (
              <option key={f} value={f}>
                {f === 'all' ? 'All statuses' : f.charAt(0).toUpperCase() + f.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <p className="text-slate-600">No expenses match this filter.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((e) => (
            <ExpenseCard
              key={e.id}
              expense={e}
              showEmployee={user.role !== 'employee'}
              showTimeline
            />
          ))}
        </div>
      )}
    </div>
  )
}
