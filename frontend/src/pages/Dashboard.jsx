import { Link, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ClipboardList,
  Loader2,
  Receipt,
  TrendingUp,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { fetchDashboardStats, fetchExpenses, fetchPendingApprovals } from '../services/api'
import ExpenseCard from '../components/ExpenseCard'

export default function Dashboard() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [stats, setStats] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const [s, ex, pen] = await Promise.all([
          user.role === 'admin' ? fetchDashboardStats(user) : Promise.resolve(null),
          fetchExpenses(user),
          user.role !== 'employee' ? fetchPendingApprovals(user) : Promise.resolve([]),
        ])
        if (!cancelled) {
          setStats(s)
          setExpenses(ex)
          setPending(pen)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user, pathname])

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  if (user.role === 'admin') {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Admin overview</h2>
          <p className="mt-1 text-slate-600">Organization-wide reimbursement metrics.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total expenses (sum)"
            value={stats ? `$${stats.totalExpenses.toLocaleString('en-US', { maximumFractionDigits: 0 })}` : '—'}
            icon={TrendingUp}
            accent="from-indigo-500 to-blue-600"
          />
          <StatCard
            title="Pending approvals"
            value={stats?.pendingApprovals ?? 0}
            icon={ClipboardList}
            accent="from-amber-500 to-orange-500"
          />
          <StatCard
            title="Approved"
            value={stats?.approvedCount ?? 0}
            icon={Receipt}
            accent="from-emerald-500 to-teal-600"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/expenses"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-indigo-700"
          >
            View all expenses
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Users className="h-4 w-4" />
            Manage users
          </button>
        </div>
      </div>
    )
  }

  if (user.role === 'manager') {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Manager workspace</h2>
          <p className="mt-1 text-slate-600">Review pending requests and team spend.</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Pending approvals
            </h3>
            <p className="mt-2 text-3xl font-bold text-slate-900">{pending.length}</p>
            <Link
              to="/approvals"
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Open approvals <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Team expenses
            </h3>
            <p className="mt-2 text-3xl font-bold text-slate-900">{expenses.length}</p>
            <Link
              to="/expenses"
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View history <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <div>
          <h3 className="mb-4 text-lg font-semibold text-slate-900">Awaiting your action</h3>
          {pending.length === 0 ? (
            <EmptyState message="No pending approvals. You're all caught up." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pending.slice(0, 4).map((e) => (
                <ExpenseCard key={e.id} expense={e} showEmployee showUsd />
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  const mine = expenses
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">My reimbursements</h2>
          <p className="mt-1 text-slate-600">Track submissions and approval status.</p>
        </div>
        <Link
          to="/submit-expense"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-indigo-700"
        >
          <Receipt className="h-4 w-4" />
          Submit expense
        </Link>
      </div>
      <div>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Recent activity
        </h3>
        {mine.length === 0 ? (
          <EmptyState
            message="No expenses yet."
            action={
              <Link
                to="/submit-expense"
                className="mt-3 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
              >
                Create your first expense
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mine.slice(0, 4).map((e) => (
              <ExpenseCard key={e.id} expense={e} showTimeline />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function StatCard({ title, value, icon: Icon, accent }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-md`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

function EmptyState({ message, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
      <p className="text-slate-600">{message}</p>
      {action}
    </div>
  )
}
