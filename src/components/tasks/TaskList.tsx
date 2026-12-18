import { useState } from 'react'
import type { Task } from '@/types'
import { TaskItem } from './TaskItem'

/**
 * A list of tasks: to do first, then done. With collapseDone, done tasks hide
 * behind a "Show 3 done" button so old work doesn't crowd a page.
 */
export function TaskList({
  tasks,
  collapseDone = false,
  contextFor,
  label,
}: {
  tasks: Task[]
  collapseDone?: boolean
  contextFor?: (task: Task) => string | undefined
  label?: string
}) {
  const [showDone, setShowDone] = useState(false)
  const open = tasks.filter((t) => !t.done)
  const done = tasks.filter((t) => t.done)
  const visible = collapseDone && !showDone ? open : tasks
  if (tasks.length === 0) return null

  return (
    <div>
      {visible.length > 0 && (
        <ul aria-label={label}>
          {visible.map((t) => <TaskItem key={t.id} task={t} context={contextFor?.(t)} />)}
        </ul>
      )}
      {collapseDone && done.length > 0 && (
        <button
          type="button"
          aria-expanded={showDone}
          onClick={() => setShowDone((v) => !v)}
          className="-ml-1 min-h-11 rounded-md px-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {showDone ? 'Hide done' : `Show ${done.length} done`}
        </button>
      )}
    </div>
  )
}
