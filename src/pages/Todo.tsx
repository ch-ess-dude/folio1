import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { TaskList } from '@/components/tasks/TaskList'
import { TASK_MAX, groupTasks, liveTasks, openCount, validateTask } from '@/lib/tasks'
import { cn } from '@/lib/utils'
import { useFolio } from '@/state/useFolio'

const WHOLE = '__whole__' // the "whole subject" choice in the chapter box

/**
 * "/app/todo": every task from every prep, under prep → subject → chapter
 * headings. Tasks added here also show on that prep's Chapters page, and in
 * the focus timer when you start a session on that chapter.
 */
export function Todo() {
  const { data } = useFolio()
  const [prepFilter, setPrepFilter] = useState<string>('all')
  const [hideDone, setHideDone] = useState(false)

  const filterId = prepFilter === 'all' ? null : prepFilter
  const groups = groupTasks(data, { prepId: filterId, hideDone })
  const all = liveTasks(data)
  const left = openCount(all)

  return (
    <>
      <PageHeader
        title="To-do"
        eyebrow="All preps"
        showWeek={false}
        meta={
          all.length > 0 && (
            <p className="text-sm text-muted-foreground">
              <span className="font-mono tabular-nums text-foreground">{left}</span> to do ·{' '}
              <span className="font-mono tabular-nums text-foreground">{all.length - left}</span> done
            </p>
          )
        }
      />

      {data.preps.length === 0 ? (
        <p className="pt-10 text-sm text-muted-foreground">
          Create a prep first, then add tasks to its subjects and chapters.{' '}
          <Link to="/app/new" className="text-primary underline-offset-4 hover:underline">New prep</Link>
        </p>
      ) : (
        <>
          <AddTaskForm defaultPrepId={filterId} />

          {all.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4">
              {data.preps.length > 1 ? (
                <ToggleGroup
                  type="single"
                  spacing={0}
                  variant="outline"
                  value={prepFilter}
                  onValueChange={(v) => v && setPrepFilter(v)}
                  aria-label="Show tasks from"
                  className="flex-wrap"
                >
                  {[{ id: 'all', name: 'All preps' }, ...data.preps].map((p) => (
                    <ToggleGroupItem
                      key={p.id}
                      value={p.id}
                      className="h-11 border-input px-4 text-muted-foreground data-[state=on]:bg-accent data-[state=on]:text-accent-foreground"
                    >
                      {p.name}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              ) : <span />}
              <button
                type="button"
                aria-pressed={hideDone}
                onClick={() => setHideDone((v) => !v)}
                className={cn(
                  'min-h-11 rounded-md px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  hideDone ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Hide done
              </button>
            </div>
          )}

          {all.length === 0 && (
            <p className="py-10 text-sm text-muted-foreground">
              Nothing on your list yet. Add a task above, or from a chapter on a prep’s Chapters page. When you start a
              session on that chapter, its tasks show up next to the timer so you can tick them off.
            </p>
          )}
          {all.length > 0 && groups.length === 0 && (
            <p className="py-10 text-sm text-muted-foreground">
              {hideDone ? 'Everything here is done.' : 'No tasks in this prep yet.'}
            </p>
          )}

          {groups.map(({ prep, subjects }) => (
            <section key={prep.id} aria-labelledby={`todo-${prep.id}`} className="border-b border-border py-8">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id={`todo-${prep.id}`} className="font-display text-3xl font-semibold">
                  <Link to={`/app/p/${prep.id}`} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {prep.name}
                  </Link>
                </h2>
                <p className="shrink-0 text-xs text-muted-foreground">
                  <span className="font-mono tabular-nums text-foreground">
                    {openCount(subjects.flatMap((s) => [...s.general, ...s.chapters.flatMap((c) => c.tasks)]))}
                  </span>{' '}
                  to do
                </p>
              </div>

              <div className="mt-4 grid gap-8 md:grid-cols-2 md:gap-x-12">
                {subjects.map(({ subject, general, chapters }) => (
                  <div key={subject.id}>
                    <h3 className="border-b border-border pb-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      {subject.name}
                    </h3>
                    {general.length > 0 && (
                      <div className="mt-3">
                        <h4 className="text-sm font-medium">Whole subject</h4>
                        <TaskList tasks={general} label={`${subject.name}: whole subject`} />
                      </div>
                    )}
                    {chapters.map(({ chapter, tasks }) => (
                      <div key={chapter.id} className="mt-3">
                        <h4 className="text-sm font-medium">{chapter.name}</h4>
                        <TaskList tasks={tasks} label={`${subject.name}: ${chapter.name}`} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </>
  )
}

/** Add a task anywhere: what, then which prep, subject and (optionally) chapter. */
function AddTaskForm({ defaultPrepId }: { defaultPrepId: string | null }) {
  const { data, getData, addTask } = useFolio()
  const firstPrep = defaultPrepId ?? data.preps[0]?.id ?? ''
  const [text, setText] = useState('')
  const [prepId, setPrepId] = useState(firstPrep)
  const [subjectId, setSubjectId] = useState('')
  const [chapterId, setChapterId] = useState(WHOLE)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [added, setAdded] = useState('')

  const subjects = data.subjects.filter((s) => s.prepId === prepId).sort((a, b) => a.createdAt - b.createdAt)
  const chapters = data.chapters.filter((c) => c.subjectId === subjectId).sort((a, b) => a.createdAt - b.createdAt)

  function submit(e: FormEvent) {
    e.preventDefault()
    const input = { prepId, subjectId, chapterId: chapterId === WHOLE ? null : chapterId, text }
    const r = validateTask(input, getData())
    setErrors(r.errors)
    if (!r.ok) {
      const first = ['text', 'prepId', 'subjectId', 'chapterId'].find((f) => r.errors[f])!
      document.getElementById(`task-${first}`)?.focus()
      return
    }
    addTask(input)
    setAdded(text.trim())
    setText('')
    document.getElementById('task-text')?.focus()
  }

  const err = (f: string) =>
    errors[f] ? { 'aria-invalid': true as const, 'aria-describedby': `task-${f}-error` } : {}
  const errText = (f: string) =>
    errors[f] && <p id={`task-${f}-error`} className="text-sm text-warn">{errors[f]}</p>

  return (
    <section aria-labelledby="add-task" className="border-b border-border py-8">
      <h2 id="add-task" className="text-sm font-medium">Add a task</h2>
      <form onSubmit={submit} noValidate className="mt-3 grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="task-text" className="sr-only">What needs doing?</Label>
          <Input
            id="task-text"
            value={text}
            maxLength={TASK_MAX + 20}
            autoComplete="off"
            placeholder="What needs doing? e.g. Solve 10 past-paper questions"
            onChange={(e) => {
              setText(e.target.value)
              setAdded('')
              if (errors.text) setErrors(({ text: _, ...rest }) => rest)
            }}
            {...err('text')}
          />
          {errText('text')}
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-start">
          <div className="grid gap-2">
            <Label htmlFor="task-prepId">Prep</Label>
            <Select value={prepId || undefined} onValueChange={(v) => { setPrepId(v); setSubjectId(''); setChapterId(WHOLE) }}>
              <SelectTrigger id="task-prepId" className="w-full" {...err('prepId')}>
                <SelectValue placeholder="Choose a prep…" />
              </SelectTrigger>
              <SelectContent position="popper">
                {data.preps.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {errText('prepId')}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="task-subjectId">Subject</Label>
            <Select
              value={subjectId || undefined}
              onValueChange={(v) => { setSubjectId(v); setChapterId(WHOLE); setErrors(({ subjectId: _, ...rest }) => rest) }}
              disabled={subjects.length === 0}
            >
              <SelectTrigger id="task-subjectId" className="w-full" {...err('subjectId')}>
                <SelectValue placeholder={subjects.length ? 'Choose a subject…' : 'No subjects yet'} />
              </SelectTrigger>
              <SelectContent position="popper">
                {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {errText('subjectId')}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="task-chapterId">Chapter <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Select value={chapterId} onValueChange={setChapterId} disabled={!subjectId}>
              <SelectTrigger id="task-chapterId" className="w-full" {...err('chapterId')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value={WHOLE}>Whole subject</SelectItem>
                {chapters.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {errText('chapterId')}
          </div>
          <Button type="submit" variant="outline" className="h-11 sm:mt-[22px]">
            <Plus aria-hidden="true" /> Add task
          </Button>
        </div>
        <p aria-live="polite" className="text-sm text-muted-foreground">{added && `Added “${added}”.`}</p>
      </form>
    </section>
  )
}
