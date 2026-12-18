import { useState } from 'react'
import { Play, Trash2 } from 'lucide-react'
import { useStartSession } from '@/components/session/useStartSession'
import { toast } from 'sonner'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ConfidencePicker } from '@/components/ConfidencePicker'
import { ConfidencePips } from '@/components/ConfidencePips'
import { InlineEditName } from '@/components/InlineEditName'
import { formatAgo } from '@/lib/dates'
import { chapterSummary, formatDuration } from '@/lib/stats'
import { validateChapter } from '@/lib/validate'
import { tasksFor } from '@/lib/tasks'
import { TaskList } from '@/components/tasks/TaskList'
import { useQuickAdd } from '@/components/tasks/QuickAddTask'
import { useFolio } from '@/state/useFolio'
import type { Chapter } from '@/types'

/**
 * One chapter on the Chapters page: name (renamable), current confidence,
 * total time and when you last studied it.
 * - Not studied yet: tap the confidence to rate it; the chapter can be deleted (with undo).
 * - Studied: confidence comes from your latest session, and it can't be deleted
 *   (that would orphan its sessions). It can still be renamed.
 */
export function ChapterRow({ chapter }: { chapter: Chapter }) {
  const { data, updateChapter, deleteChapter, restoreChapter } = useFolio()
  const startSession = useStartSession()
  const [rating, setRating] = useState(false)
  const s = chapterSummary(chapter, data.entries)
  const studied = s.sessions > 0
  const tasks = tasksFor(data, chapter.subjectId, chapter.id)
  const quickAdd = useQuickAdd({ prepId: chapter.prepId, subjectId: chapter.subjectId, chapterId: chapter.id }, chapter.name)

  function handleDelete() {
    const removed = deleteChapter(chapter.id)
    if (!removed) return
    toast(`Deleted ${removed.name}`, {
      duration: 6000,
      action: { label: 'Undo', onClick: () => restoreChapter(removed) },
    })
  }

  return (
    <li className="py-1.5">
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 sm:grid-cols-[1fr_9rem_9rem_8.25rem]">
      <div className="col-span-3 min-w-0 sm:col-span-1">
        <InlineEditName
          value={chapter.name}
          maxLength={80}
          label={`Rename chapter ${chapter.name}`}
          validate={(name) => validateChapter(name, chapter.subjectId, data, chapter.id).errors.name}
          onSave={(name) => updateChapter(chapter.id, { name })}
        >
          <span className="min-w-0 break-words text-sm">{chapter.name}</span>
        </InlineEditName>
      </div>

      {/* confidence */}
      <div>
        {studied ? (
          <span title="From your most recent session">
            <ConfidencePips value={s.confidence} />
          </span>
        ) : (
          <Popover open={rating} onOpenChange={setRating}>
            <PopoverTrigger
              aria-label={`Rate confidence in ${chapter.name}`}
              className="-ml-2 inline-flex min-h-11 items-center rounded-md px-2 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ConfidencePips value={s.confidence} />
            </PopoverTrigger>
            <PopoverContent className="w-72">
              <p className="mb-3 text-sm font-medium">How confident are you in {chapter.name}?</p>
              <ConfidencePicker
                value={chapter.startConfidence}
                label={`Confidence in ${chapter.name}`}
                onChange={(v) => {
                  updateChapter(chapter.id, { startConfidence: v })
                  if (v) setRating(false)
                }}
              />
            </PopoverContent>
          </Popover>
        )}
      </div>

      {/* time studied + last studied */}
      <p className="text-right text-xs text-muted-foreground sm:text-left">
        {studied ? (
          <>
            <span className="font-mono tabular-nums text-foreground">{formatDuration(s.totalMinutes)}</span>
            {' · '}
            {formatAgo(s.lastDate!)}
          </>
        ) : (
          'Not studied yet'
        )}
      </p>

      <div className="flex justify-end">
        {quickAdd.button}
        <button
          type="button"
          onClick={() => startSession({ prepId: chapter.prepId, subjectId: chapter.subjectId, chapterId: chapter.id })}
          aria-label={`Start a session on ${chapter.name}`}
          className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Play className="size-4" aria-hidden="true" />
        </button>
        {!studied ? (
          <button
            type="button"
            onClick={handleDelete}
            aria-label={`Delete chapter ${chapter.name}`}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground opacity-70 transition-[color,opacity] hover:text-destructive hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <span className="size-11" aria-hidden="true" />
        )}
      </div>
    </div>

      {/* this chapter's to-do list (also on the To-do page and next to the focus timer) */}
      {(tasks.length > 0 || quickAdd.open) && (
        <div className="mb-2 max-w-[560px] pl-4 sm:pl-5 border-l border-border ml-1">
          <TaskList tasks={tasks} collapseDone label={`To do for ${chapter.name}`} />
          {quickAdd.input && <div className="mt-1">{quickAdd.input}</div>}
        </div>
      )}
    </li>
  )
}
