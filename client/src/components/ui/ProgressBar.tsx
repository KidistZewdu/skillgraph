export function ProgressBar({
  value,
  label,
  showValue = true,
}: {
  value: number
  label?: string
  showValue?: boolean
}) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div className="w-full">
      {(label || showValue) && (
        <div className="mb-1.5 flex justify-between text-xs text-slate-500 dark:text-slate-400">
          {label ? <span>{label}</span> : <span />}
          {showValue ? <span className="font-medium text-brand-600 dark:text-brand-300">{clamped}%</span> : null}
        </div>
      )}
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500 transition-all duration-500 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}