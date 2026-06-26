import { Calendar, Hash, User } from 'lucide-react'

function formatDate(d) {
  if (d == null) return '—'
  if (typeof d === 'string') return d.slice(0, 10)
  try {
    return new Date(d).toISOString().slice(0, 10)
  } catch {
    return String(d)
  }
}
import StatusBadge from './StatusBadge'
import ApprovalTimeline from './ApprovalTimeline'
import { convertToUsd, formatMoney } from '../utils/currency'

export default function ExpenseCard({
  expense,
  showEmployee = false,
  showTimeline = false,
  showUsd = false,
  actions,
}) {
  const usd = convertToUsd(expense.amount, expense.currency)

  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm shadow-slate-200/50 transition hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-2xl font-semibold tracking-tight text-slate-900">
            {formatMoney(expense.amount, expense.currency)}
          </p>
          {showUsd && expense.currency !== 'USD' && (
            <p className="text-xs text-slate-500">
              ≈ {formatMoney(usd, 'USD')} USD
            </p>
          )}
          <p className="mt-1 text-sm font-medium text-slate-700">{expense.category}</p>
          {showEmployee && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
              <User className="h-4 w-4 text-slate-400" />
              {expense.employeeName || '—'}
            </p>
          )}
        </div>
        <StatusBadge status={expense.status} />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{expense.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" />
          {formatDate(expense.date)}
        </span>
        <span className="inline-flex items-center gap-1">
          <Hash className="h-3.5 w-3.5" />
          {String(expense.id ?? '')}
        </span>
      </div>
      {expense.rejectComment && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">
          Rejection note: {expense.rejectComment}
        </p>
      )}
      {showTimeline && expense.timeline?.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Approval flow
          </p>
          <ApprovalTimeline steps={expense.timeline} />
        </div>
      )}
      {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
    </article>
  )
}
