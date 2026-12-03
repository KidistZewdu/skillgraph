import type { ReactNode } from 'react'

/** Wraps Recharts so flex/grid parents don't cause horizontal overflow on small screens. */
export function ChartContainer({
  children,
  className = 'h-64',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`relative min-h-48 min-w-0 w-full max-w-full overflow-hidden ${className}`}>
      <div className="absolute inset-0 min-w-0">
        {children}
      </div>
    </div>
  )
}