import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Receipt,
  History,
  CheckSquare,
  Users,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const baseClass =
  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors'
const idle = 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
const active = 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100'

export default function Sidebar({ mobileOpen, onNavigate }) {
  const { role } = useAuth()

  const linkClass = ({ isActive }) =>
    `${baseClass} ${isActive ? active : idle}`

  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'employee'] },
    { to: '/submit-expense', label: 'Submit expense', icon: Receipt, roles: ['employee'] },
    { to: '/expenses', label: 'Expense history', icon: History, roles: ['admin', 'manager', 'employee'] },
    { to: '/approvals', label: 'Approvals', icon: CheckSquare, roles: ['admin', 'manager'] },
  ]

  const filtered = items.filter((i) => i.roles.includes(role))

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm transition-opacity md:hidden ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
        onClick={onNavigate}
      />
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform md:static md:translate-x-0
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Smart Reimburse</p>
            <p className="text-xs text-slate-500">Management</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {filtered.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={linkClass} onClick={onNavigate}>
              <Icon className="h-5 w-5 shrink-0 opacity-80" />
              {label}
            </NavLink>
          ))}
        </nav>
        {role === 'admin' && (
          <div className="border-t border-slate-100 p-3">
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl border border-dashed border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Users className="h-5 w-5" />
              Manage users
            </button>
          </div>
        )}
      </aside>
    </>
  )
}
