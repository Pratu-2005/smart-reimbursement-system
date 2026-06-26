import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Check, Loader2, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  approveExpenseRequest,
  fetchPendingApprovals,
  rejectExpenseRequest,
} from '../services/api'
import ExpenseCard from '../components/ExpenseCard'

export default function Approvals() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const { showToast } = useToast()
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalId, setModalId] = useState(null)
  const [comment, setComment] = useState('')
  const [acting, setActing] = useState(false)

  const refresh = useCallback(async () => {
    const data = await fetchPendingApprovals(user)
    setPending(data)
  }, [user])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        await refresh()
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [refresh, pathname])

  async function handleApprove(id) {
    setActing(true)
    try {
      await approveExpenseRequest(id, user)
      showToast('Expense approved', 'success')
      await refresh()
    } catch (err) {
      showToast(err.message || 'Approval failed', 'error')
    } finally {
      setActing(false)
    }
  }

  async function handleRejectSubmit(e) {
    e.preventDefault()
    if (!modalId) return
    setActing(true)
    try {
      await rejectExpenseRequest(modalId, comment, user)
      showToast('Expense rejected', 'info')
      setModalId(null)
      setComment('')
      await refresh()
    } catch (err) {
      showToast(err.message || 'Rejection failed', 'error')
    } finally {
      setActing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">Approvals</h2>
        <p className="mt-1 text-slate-600">Review and action pending reimbursement requests.</p>
      </div>

      {pending.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <p className="text-slate-600">No pending approvals.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {pending.map((e) => (
            <ExpenseCard
              key={e.id}
              expense={e}
              showEmployee
              showUsd
              actions={
                <>
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleApprove(e.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <Check className="h-4 w-4" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => setModalId(e.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    <X className="h-4 w-4" />
                    Reject
                  </button>
                </>
              }
            />
          ))}
        </div>
      )}

      {modalId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center">
          <div
            className="absolute inset-0"
            aria-hidden="true"
            onClick={() => !acting && setModalId(null)}
          />
          <form
            onSubmit={handleRejectSubmit}
            className="relative w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-slate-900">Reject expense</h3>
            <p className="mt-1 text-sm text-slate-600">
              Add an optional comment for the employee.
            </p>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              placeholder="Reason for rejection…"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={acting}
                onClick={() => setModalId(null)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={acting}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {acting ? 'Submitting…' : 'Confirm reject'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
