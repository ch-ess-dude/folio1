/**
 * Fictional sample data (SPEC F5), built relative to "now" so it always looks
 * like the last 14 days. No real people, schools or places.
 *
 * It is designed to trigger the alerts:
 * - JEE prep (2.5 h on school days, 5 h at weekends): Chemistry's last session
 *   was 6 days ago (A1), it's 9.5 hours short of its 22.5 h week (A2), Electrochemistry and Rotational motion were rated 2 recently (A3),
 *   Thermodynamics was rated Shaky and never studied (A8), and Mathematics
 *   takes most of the week (A7). Chemistry comes out as the weakest subject.
 * - Board prep: exactly meets its weekly goal (A6), and its exam is 12 days
 *   away (A9, the optional exam countdown).
 */
import type { Chapter, Confidence, Entry, FolioData, Prep, Subject, Task } from '../types.ts'
import { addDays, todayLocal } from './dates.ts'
import { makeId } from './ids.ts'

const DAY_MS = 24 * 60 * 60 * 1000

interface PrepPlan {
  name: string
  dailyGoalHours: number
  /** optional per-weekday targets, Sun … Sat */
  dayGoals?: number[]
  examInDays: number
  subjects: Record<string, [chapter: string, startConfidence: Confidence | null][]>
  /** [days ago, subject, chapter, minutes, confidence, note] */
  sessions: [number, string, string, number, Confidence, string][]
  /** to-do list: [subject, chapter (null = whole subject), text, done N days ago (null = still to do)] */
  tasks?: [string, string | null, string, number | null][]
}

const PLANS: PrepPlan[] = [
  {
    name: 'JEE prep',
    dailyGoalHours: 3,
    dayGoals: [5, 2.5, 2.5, 2.5, 2.5, 2.5, 5], // lighter on school days: 22.5 h a week
    examInDays: 40, // shows a countdown, no alert yet
    subjects: {
      Physics: [['Kinematics', 3], ['Laws of motion', 3], ['Rotational motion', 2], ['Electrostatics', null]],
      Chemistry: [['Mole concept', 3], ['Chemical bonding', 3], ['Electrochemistry', 2], ['Thermodynamics', 2]],
      Mathematics: [['Limits', 3], ['Integration', 2], ['Probability', 3], ['Matrices', 4]],
    },
    sessions: [
      [13, 'Physics', 'Kinematics', 60, 3, 'Projectile problems'],
      [13, 'Chemistry', 'Mole concept', 45, 3, ''],
      [12, 'Mathematics', 'Limits', 75, 3, 'Standard limits'],
      [12, 'Chemistry', 'Chemical bonding', 50, 3, 'Hybridisation'],
      [11, 'Physics', 'Laws of motion', 90, 3, 'Friction and pulleys'],
      [11, 'Mathematics', 'Limits', 45, 3, ''],
      [10, 'Mathematics', 'Integration', 60, 2, 'By parts is confusing'],
      [10, 'Chemistry', 'Mole concept', 40, 4, ''],
      [9, 'Physics', 'Kinematics', 45, 4, 'Relative motion'],
      [8, 'Chemistry', 'Electrochemistry', 55, 2, 'Nernst equation'],
      [8, 'Mathematics', 'Probability', 60, 3, ''],
      [7, 'Physics', 'Rotational motion', 70, 3, 'Moment of inertia'],
      [6, 'Chemistry', 'Chemical bonding', 40, 3, 'MO theory'],
      [6, 'Mathematics', 'Integration', 90, 3, 'Substitution practice'],
      [5, 'Physics', 'Rotational motion', 45, 2, 'Rolling still unclear'],
      [5, 'Mathematics', 'Matrices', 80, 4, ''],
      [4, 'Mathematics', 'Limits', 60, 4, 'Past paper questions'],
      [4, 'Physics', 'Electrostatics', 50, 3, ''],
      [3, 'Mathematics', 'Probability', 75, 3, 'Bayes theorem'],
      [3, 'Mathematics', 'Integration', 60, 4, ''],
      [2, 'Physics', 'Laws of motion', 40, 4, ''],
      [2, 'Mathematics', 'Matrices', 90, 4, 'Determinants'],
      [1, 'Mathematics', 'Probability', 70, 4, ''],
      [1, 'Physics', 'Kinematics', 30, 5, 'Quick revision'],
      [0, 'Mathematics', 'Integration', 50, 4, 'Definite integrals'],
    ],
    tasks: [
      ['Chemistry', 'Electrochemistry', 'Redo the Nernst equation examples', null],
      ['Chemistry', 'Electrochemistry', 'Solve 15 past-paper questions', null],
      ['Chemistry', 'Thermodynamics', 'Read the first section of the chapter', null],
      ['Chemistry', null, 'Make a formula sheet for physical chemistry', null],
      ['Physics', 'Rotational motion', 'Practise moment of inertia problems', null],
      ['Physics', 'Rotational motion', 'Watch the rolling-motion lecture', 2],
      ['Mathematics', 'Integration', 'Finish exercise 7.2', null],
      ['Mathematics', 'Integration', 'Integration by parts drill', 3],
    ],
  },
  {
    name: 'Board prep',
    dailyGoalHours: 1.5,
    examInDays: 12, // close: countdown turns red and the exam alert (A9) shows
    subjects: {
      English: [['Prose', 3], ['Poetry', 2], ['Grammar and writing', 4]],
      'Computer Science': [['Python basics', 4], ['SQL', 3], ['Data structures', 3]],
    },
    sessions: [
      [9, 'English', 'Prose', 45, 3, ''],
      [6, 'Computer Science', 'Python basics', 90, 4, 'Functions and loops'],
      [5, 'English', 'Prose', 60, 3, 'Chapter summaries'],
      [4, 'Computer Science', 'SQL', 120, 3, 'Joins'],
      [3, 'English', 'Poetry', 60, 3, ''],
      [2, 'Computer Science', 'Data structures', 150, 4, 'Stacks and queues'],
      [1, 'English', 'Grammar and writing', 90, 4, 'Letter writing'],
      [0, 'Computer Science', 'SQL', 60, 4, ''],
    ],
    tasks: [
      ['English', 'Poetry', 'Learn the themes of the first three poems', null],
      ['English', 'Poetry', 'Write one practice answer', null],
      ['Computer Science', 'SQL', 'Practise GROUP BY queries', null],
      ['Computer Science', 'Data structures', 'Code a queue from scratch', 2],
    ],
  },
]

export function buildSampleData(now: Date = new Date()): FolioData {
  const today = todayLocal(now)
  const t = now.getTime()
  const data: FolioData = { version: 2, preps: [], subjects: [], chapters: [], entries: [], tasks: [] }
  let tick = 0

  for (const plan of PLANS) {
    const created = t - 15 * DAY_MS + tick++ // the preps were set up 15 days ago
    const prep: Prep = {
      id: makeId('p'),
      name: plan.name,
      dailyGoalHours: plan.dailyGoalHours,
      ...(plan.dayGoals ? { dayGoals: plan.dayGoals } : {}),
      examDate: addDays(today, plan.examInDays),
      createdAt: created,
    }
    data.preps.push(prep)

    const chapterIds = new Map<string, Chapter>()
    for (const [subjectName, chapters] of Object.entries(plan.subjects)) {
      const subject: Subject = { id: makeId('s'), prepId: prep.id, name: subjectName, createdAt: created + tick++ }
      data.subjects.push(subject)
      for (const [name, startConfidence] of chapters) {
        const chapter: Chapter = {
          id: makeId('c'), prepId: prep.id, subjectId: subject.id, name, startConfidence, createdAt: created + tick++,
        }
        data.chapters.push(chapter)
        chapterIds.set(`${subjectName}/${name}`, chapter)
      }
    }

    plan.sessions.forEach(([daysAgo, subjectName, chapterName, minutes, confidence, note], i) => {
      const chapter = chapterIds.get(`${subjectName}/${chapterName}`)!
      // created earlier for older sessions; never in the future
      const createdAt = Math.min(t, t - daysAgo * DAY_MS - (plan.sessions.length - i) * 60_000)
      const entry: Entry = {
        id: makeId('e'),
        prepId: prep.id,
        subjectId: chapter.subjectId,
        chapterId: chapter.id,
        date: addDays(today, -daysAgo),
        minutes,
        confidence,
        note,
        source: i % 3 === 0 ? 'manual' : 'timer',
        createdAt,
        updatedAt: createdAt,
      }
      data.entries.push(entry)
    })

    plan.tasks?.forEach(([subjectName, chapterName, text, doneDaysAgo], i) => {
      const subject = data.subjects.find((x) => x.prepId === prep.id && x.name === subjectName)!
      const chapter = chapterName ? chapterIds.get(`${subjectName}/${chapterName}`)! : null
      const createdAt = t - 5 * DAY_MS + i * 60_000 // written down 5 days ago, in this order
      const task: Task = {
        id: makeId('t'),
        prepId: prep.id,
        subjectId: subject.id,
        chapterId: chapter?.id ?? null,
        text,
        done: doneDaysAgo !== null,
        doneAt: doneDaysAgo === null ? null : t - doneDaysAgo * DAY_MS,
        createdAt,
      }
      data.tasks!.push(task)
    })
  }
  return data
}
