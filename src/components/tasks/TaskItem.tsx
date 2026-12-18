import { Check, Timer, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useFolio } from '@/state/useFolio'
import type { Task } from '@/types'

/**
 * One to-do: a tick box, the text (crossed out once done) and a remove button.
 * The tick box is a real button with role="checkbox", 44px to tap, and it
 * announces the task's text and whether it's done.
 */
export function TaskItem({ task, context, readOnly }: { task: Task; context?: string; readOnly?: boolean }) {
  const { toggleTask, deleteTask, restoreTask } = useFolio()

  function remove() {
    const removed = deleteTask(task.id)
    if (!removed) return
    toast(`Removed “${removed.text}”`, {
      duration: 6000,
      action: { label: 'Undo', onClick: () => restoreTask(removed) },
    })
  }

  return (
    <li className="group flex items-start">
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.text}
        disabled={readOnly}
        onClick={() => toggleTask(task.id)}
        className="-ml-3 inline-flex size-11 shrink-0 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
      >
        <span
          aria-hidden="true"
          className={cn(
            'flex size-[18px] items-center justify-center rounded-[5px] border transition-colors',
            task.done ? 'border-primary bg-primary text-primary-foreground' : 'border-input group-hover:border-muted-foreground',
          )}
        >
          {task.done && <Check className="size-3.5 motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-150" strokeWidth={3} />}
        </span>
      </button>

      <div className="min-w-0 flex-1 py-3 text-sm leading-5">
        <span
          className={cn(
            'break-words transition-colors',
            task.done && 'text-muted-foreground line-through decoration-muted-foreground/70',
          )}
        >
          {task.text}
        </span>
        {(context || task.fromSession) && (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            {context}
            {context && task.fromSession && <span aria-hidden="true">·</span>}
            {task.fromSession && (
              <span className="inline-flex items-center gap-1">
                <Timer className="size-3" aria-hidden="true" /> from a focus session
              </span>
            )}
          </span>
        )}
      </div>

      {!readOnly && (
        <button
          type="button"
          onClick={remove}
          aria-label={`Remove task: ${task.text}`}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-60 transition-[color,opacity] hover:text-destructive hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </li>
  )
}
