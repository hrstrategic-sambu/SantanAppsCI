import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

/** Kondisi kosong — port `EmptyState` PA. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-16 text-center ${className}`}>
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-gray-100 bg-gray-50">
        <Icon className="h-6 w-6 text-gray-300" />
      </div>
      <p className="text-sm font-semibold text-gray-500">{title}</p>
      {description && <p className="mt-1 max-w-xs text-xs text-gray-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export default EmptyState
