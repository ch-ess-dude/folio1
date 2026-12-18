import { tasksForSession } from '@/lib/tasks'
import { useFolio } from '@/state/useFolio'
import type { ActiveSession } from '@/types'
import { TaskList } from './TaskList'
import { TaskInput } from './QuickAddTask'

/**
 * The to-do list next to the focus timer: tasks for this chapter, plus the
 * ones for the whole subject. Ticking one crosses it out (it stays visible for
 * the rest of the session). New tasks can be added for this chapter.
 */
export function SessionTasks({ session, chapterName }: { session: ActiveSession; chapterName: string }) {
  const { data } = useFolio()
  const tasks = tasksForSession(data, session)
  const done = tasks.filter((t) => t.done).length
  const contextFor = (t: { chapterId: string | null }) => (t.chapterId === null ? 'Whole subject' : undefined)

  return (
    <section aria-labelledby="session-tasks">
      <div className="mb-1 flex items-baseline justify-between gap-4">
        <h2 id="session-tasks" className="text-xs uppercase tracking-[0.16em] text-muted-foreground">To do</h2>
        {tasks.length > 0 && (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            <span className="font-mono tabular-nums text-foreground">{done}</span> of{' '}
            <span className="font-mono tabular-nums text-foreground">{tasks.length}</span> done
          </p>
        )}
      </div>
      {tasks.length === 0 && (
        <p className="py-2 text-sm text-muted-foreground">No tasks for {chapterName} yet. Add what you plan to get done.</p>
      )}
      <TaskList tasks={tasks} contextFor={contextFor} label={`To do for ${chapterName}`} />
      <div className="mt-2">
        <TaskInput
          place={{ prepId: session.prepId, subjectId: session.subjectId, chapterId: session.chapterId }}
          label={`New task for ${chapterName}`}
          placeholder="Add a task for this chapter"
        />
      </div>
    </section>
  )
}
