import { Check } from 'lucide-react'

const dotStyles = {
  completed: 'bg-emerald-500 text-white ring-emerald-200',
  current: 'bg-amber-400 text-white ring-amber-200',
  pending: 'bg-slate-200 text-slate-500 ring-slate-200',
}

export default function ApprovalTimeline({ steps = [] }) {
  if (!steps.length) {
    return (
      <p className="text-sm text-slate-500">No approval flow available.</p>
    )
  }

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="flex min-w-max items-center">
        {steps.map((step, i) => (
          <div key={step.key || step.label} className="flex items-center">
            <div className="flex flex-col items-center gap-1.5 px-1">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-white ${dotStyles[step.state] || dotStyles.pending}`}
              >
                {step.state === 'completed' ? (
                  <Check className="h-4 w-4" strokeWidth={3} />
                ) : (
                  <span className="text-xs font-bold">{i + 1}</span>
                )}
              </div>
              <span className="w-20 text-center text-[11px] font-medium leading-tight text-slate-600">
                {step.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`mx-0.5 h-0.5 w-8 shrink-0 rounded sm:w-12 ${
                  step.state === 'completed' ? 'bg-emerald-300' : 'bg-slate-200'
                }`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
