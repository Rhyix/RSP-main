import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { getStoredUser } from '../../services/authService'
import { exportWeeklyReportDocx } from '../../services/reportService'

const tabs = [
  { key: 'daily', label: 'Daily', path: '/user/daily' },
  { key: 'weekly', label: 'Weekly', path: '/user/weekly' },
  { key: 'monthly', label: 'Monthly', path: '/user/monthly' },
  { key: 'profile', label: 'Profile', path: '/user/profile' },
  { key: 'settings', label: 'Settings', path: '/user/settings' },
]

const cardClass = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-200'
const ENTRIES_STORAGE_KEY = 'rsp_user_entries_v1'
const DATE_STORAGE_KEY = 'rsp_user_selected_date_v1'
const WORKDAY_START = '08:00'
const WORKDAY_END = '17:00'
const DEFAULT_ENTRY_MINUTES = 30

const formatRange = (start, end) => `${start} - ${end}`

function pad2(value) {
  return String(value).padStart(2, '0')
}

function toIso(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function todayISO() {
  return toIso(new Date())
}

function isoToDate(iso) {
  return new Date(`${iso}T00:00:00`)
}

function minutesBetween(start, end) {
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  return eh * 60 + em - (sh * 60 + sm)
}

function timeToMinutes(time) {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function addMinutes(time, minutes) {
  const total = timeToMinutes(time) + minutes
  const hour = Math.floor(total / 60)
  const minute = total % 60
  return `${pad2(hour)}:${pad2(minute)}`
}

function formatMinutes(total) {
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} mins`
  if (m === 0) return `${h} hour${h > 1 ? 's' : ''}`
  return `${h} hour${h > 1 ? 's' : ''}, ${m} mins`
}

function formatDateLong(iso) {
  return isoToDate(iso).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getWeekRange(anchorIso) {
  const anchor = isoToDate(anchorIso)
  const dayOffset = (anchor.getDay() + 6) % 7
  const start = new Date(anchor)
  start.setDate(start.getDate() - dayOffset)
  const end = new Date(start)
  end.setDate(end.getDate() + 6)
  return { start, end, startIso: toIso(start), endIso: toIso(end) }
}

function getIsoWeekNumber(date) {
  const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = utcDate.getUTCDay() || 7
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1))
  return Math.ceil((((utcDate - yearStart) / 86400000) + 1) / 7)
}

function coveredPeriodText(start, end) {
  return `${start.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })} - ${end.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })}`
}

function resolveActiveTab(pathname, fallbackView) {
  if (pathname.includes('/weekly')) return 'weekly'
  if (pathname.includes('/monthly')) return 'monthly'
  if (pathname.includes('/profile')) return 'profile'
  if (pathname.includes('/settings')) return 'settings'
  if (pathname.includes('/daily')) return 'daily'
  if (fallbackView === 'dashboard') return 'daily'
  return fallbackView
}

function isValidEntry(entry) {
  return (
    entry &&
    typeof entry.id === 'string' &&
    typeof entry.date === 'string' &&
    typeof entry.start === 'string' &&
    typeof entry.end === 'string' &&
    typeof entry.desc === 'string' &&
    typeof entry.minutes === 'number'
  )
}

function getSeedEntries() {
  return [
    {
      id: '1',
      date: todayISO(),
      start: '08:00',
      end: '08:30',
      desc: 'Implemented report entry form validation and duration preview.',
    },
    {
      id: '2',
      date: todayISO(),
      start: '08:30',
      end: '09:45',
      desc: 'Designed responsive report cards for mobile and desktop table view.',
    },
  ].map((item) => ({ ...item, minutes: minutesBetween(item.start, item.end) }))
}

function loadEntries() {
  if (typeof window === 'undefined') return getSeedEntries()

  try {
    const raw = window.localStorage.getItem(ENTRIES_STORAGE_KEY)
    if (!raw) return getSeedEntries()
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return getSeedEntries()
    const items = parsed.filter(isValidEntry)
    return items.length ? items : getSeedEntries()
  } catch {
    return getSeedEntries()
  }
}

function loadSelectedDate() {
  if (typeof window === 'undefined') return todayISO()
  const value = window.localStorage.getItem(DATE_STORAGE_KEY)
  if (!value) return todayISO()
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : todayISO()
}

const UserWorkspacePage = ({ view = 'daily' }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const { onLogout } = useOutletContext() || {}

  const user = getStoredUser()
  const displayName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.email || 'User'

  const activeTab = resolveActiveTab(location.pathname, view)

  const [entries, setEntries] = useState(loadEntries)
  const [date, setDate] = useState(loadSelectedDate)
  const [start, setStart] = useState('08:00')
  const [end, setEnd] = useState('08:30')
  const [desc, setDesc] = useState('')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('Newest')
  const [formError, setFormError] = useState('')
  const [exportingWeeklyDocx, setExportingWeeklyDocx] = useState(false)
  const [weeklyExportError, setWeeklyExportError] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries))
    }
  }, [entries])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DATE_STORAGE_KEY, date)
    }
  }, [date])

  const durationPreview = useMemo(() => formatMinutes(Math.max(0, minutesBetween(start, end))), [start, end])

  const entriesForSelectedDate = useMemo(() => {
    return entries
      .filter((entry) => entry.date === date)
      .sort((a, b) => {
        if (a.end !== b.end) return a.end > b.end ? 1 : -1
        return a.start > b.start ? 1 : -1
      })
  }, [date, entries])

  const lastEntryForDate = entriesForSelectedDate.at(-1) || null
  const isWorkdayComplete = !!lastEntryForDate && timeToMinutes(lastEntryForDate.end) >= timeToMinutes(WORKDAY_END)

  useEffect(() => {
    if (!lastEntryForDate) {
      setStart(WORKDAY_START)
      setEnd(addMinutes(WORKDAY_START, DEFAULT_ENTRY_MINUTES))
      return
    }

    const nextStart = lastEntryForDate.end
    if (timeToMinutes(nextStart) >= timeToMinutes(WORKDAY_END)) {
      setStart(WORKDAY_END)
      setEnd(WORKDAY_END)
      return
    }

    setStart(nextStart)
    const computedEnd = addMinutes(nextStart, DEFAULT_ENTRY_MINUTES)
    setEnd(timeToMinutes(computedEnd) > timeToMinutes(WORKDAY_END) ? WORKDAY_END : computedEnd)
  }, [date, lastEntryForDate])

  const dailyEntries = useMemo(() => {
    const search = query.trim().toLowerCase()
    let items = entries.filter((entry) => entry.date === date)

    if (search) {
      items = items.filter(
        (entry) => entry.desc.toLowerCase().includes(search) || `${entry.start}-${entry.end}`.includes(search),
      )
    }

    const sorted = [...items]
    if (sort === 'Newest') sorted.sort((a, b) => (a.start < b.start ? 1 : -1))
    if (sort === 'Oldest') sorted.sort((a, b) => (a.start > b.start ? 1 : -1))
    if (sort === 'Longest') sorted.sort((a, b) => b.minutes - a.minutes)
    return sorted
  }, [date, entries, query, sort])

  const totalDailyMinutes = useMemo(() => dailyEntries.reduce((sum, entry) => sum + entry.minutes, 0), [dailyEntries])

  const weekRange = useMemo(() => getWeekRange(date), [date])
  const weekNo = useMemo(() => getIsoWeekNumber(weekRange.start), [weekRange.start])
  const coveredPeriod = useMemo(() => coveredPeriodText(weekRange.start, weekRange.end), [weekRange.end, weekRange.start])

  const weekEntries = useMemo(() => {
    return entries
      .filter((entry) => entry.date >= weekRange.startIso && entry.date <= weekRange.endIso)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date > b.date ? 1 : -1
        return a.start > b.start ? 1 : -1
      })
  }, [entries, weekRange.endIso, weekRange.startIso])

  const weeklyTotalMinutes = useMemo(() => weekEntries.reduce((sum, entry) => sum + entry.minutes, 0), [weekEntries])

  const weekTotalsByDate = useMemo(() => {
    return weekEntries.reduce((acc, entry) => {
      acc[entry.date] = (acc[entry.date] || 0) + entry.minutes
      return acc
    }, {})
  }, [weekEntries])

  const monthlySummary = useMemo(() => {
    const grouped = entries.reduce((acc, entry) => {
      const key = entry.date.slice(0, 7)
      acc[key] = (acc[key] || 0) + entry.minutes
      return acc
    }, {})

    return Object.entries(grouped).sort(([a], [b]) => (a < b ? 1 : -1))
  }, [entries])

  const addEntry = () => {
    setFormError('')
    const mins = minutesBetween(start, end)

    if (isWorkdayComplete) {
      setFormError("You have completed today's work schedule.")
      return
    }

    if (!desc.trim()) {
      setFormError('Please add work accomplished before creating an entry.')
      return
    }

    if (timeToMinutes(start) < timeToMinutes(WORKDAY_START) || timeToMinutes(end) > timeToMinutes(WORKDAY_END)) {
      setFormError('Entry must be within work hours (08:00 to 17:00).')
      return
    }

    if (mins <= 0) {
      setFormError('End time must be later than start time.')
      return
    }

    const lastEnd = lastEntryForDate ? lastEntryForDate.end : WORKDAY_START
    if (timeToMinutes(start) < timeToMinutes(lastEnd)) {
      setFormError('Start time cannot be earlier than the last entry end time.')
      return
    }

    const overlaps = entries.filter((entry) => entry.date === date).some((entry) => entry.start < end && entry.end > start)

    if (overlaps) {
      setFormError('Time overlaps with an existing entry.')
      return
    }

    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    setEntries((prev) => [{ id, date, start, end, desc: desc.trim(), minutes: mins }, ...prev])
    setDesc('')
  }

  const removeEntry = (id) => {
    setEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  const getWeeklyPrintRoute = (autoPrint = false) => {
    const params = new URLSearchParams({
      start: weekRange.startIso,
      end: weekRange.endIso,
      source: 'workspace',
    })
    if (autoPrint) {
      params.set('autoprint', '1')
    }
    return `/print/weekly/${weekNo}?${params.toString()}`
  }

  const openWeeklyPreview = () => {
    navigate(getWeeklyPrintRoute(false))
  }

  const printWeeklyReport = async () => {
    setWeeklyExportError('')
    setExportingWeeklyDocx(true)

    try {
      const { blob, filename } = await exportWeeklyReportDocx(weekNo)
      const objectUrl = window.URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = objectUrl
      anchor.download = filename
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.URL.revokeObjectURL(objectUrl)
    } catch (err) {
      const detail = err?.response?.data?.detail
      setWeeklyExportError(detail || 'Unable to export DOCX right now. Please try again.')
    } finally {
      setExportingWeeklyDocx(false)
    }
  }

  const renderDailyView = () => (
    <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      <section className={cardClass}>
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-xl font-semibold text-slate-900">New entry</h2>
          <p className="mt-1 text-sm text-slate-600">Log work with time covered and accomplishment.</p>
        </div>

        <div className="space-y-4 px-5 py-5">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Date</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Start</span>
              <input type="time" value={start} onChange={(event) => setStart(event.target.value)} className={inputClass} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">End</span>
              <input type="time" value={end} onChange={(event) => setEnd(event.target.value)} className={inputClass} />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-slate-600">Duration preview</p>
              <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">
                {durationPreview}
              </span>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Work accomplished</span>
            <textarea
              value={desc}
              onChange={(event) => setDesc(event.target.value)}
              rows={4}
              placeholder="Describe what you accomplished"
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-200"
            />
          </label>

          {formError ? <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</p> : null}

          <button
            type="button"
            onClick={addEntry}
            disabled={isWorkdayComplete}
            className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Add Entry
          </button>

          {isWorkdayComplete ? (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">You have completed today's work schedule.</p>
          ) : null}
        </div>
      </section>

      <div className="space-y-5">
        <section className={cardClass}>
          <div className="space-y-4 px-5 py-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Daily entries</h2>
                <p className="text-sm text-slate-600">{formatDateLong(date)}</p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search entries"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-200 sm:w-64"
                />
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-200 sm:w-40"
                >
                  <option>Newest</option>
                  <option>Oldest</option>
                  <option>Longest</option>
                </select>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="hidden w-full md:table">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Time covered</th>
                    <th className="px-4 py-3">Work accomplished</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {dailyEntries.length === 0 ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-sm text-slate-500" colSpan={4}>
                        No entries yet. Add your first accomplishment.
                      </td>
                    </tr>
                  ) : (
                    dailyEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 text-sm font-semibold text-slate-900">{formatRange(entry.start, entry.end)}</td>
                        <td className="px-4 py-3 text-sm text-slate-700">{entry.desc}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-900">{formatMinutes(entry.minutes)}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => removeEntry(entry.id)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div className="space-y-3 p-3 md:hidden">
                {dailyEntries.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                    No entries yet. Add your first accomplishment.
                  </p>
                ) : (
                  dailyEntries.map((entry) => (
                    <article key={entry.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{formatRange(entry.start, entry.end)}</p>
                          <p className="text-xs text-slate-500">{formatMinutes(entry.minutes)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeEntry(entry.id)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-xs text-slate-700"
                        >
                          Delete
                        </button>
                      </div>
                      <p className="mt-2 text-sm text-slate-700">{entry.desc}</p>
                    </article>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        <section className={cardClass}>
          <div className="px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">Today summary</h3>
          </div>
          <div className="border-t border-slate-200 px-5 py-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Entries</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{dailyEntries.length}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{formatMinutes(totalDailyMinutes)}</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )

  const renderWeeklyView = () => (
    <section className={`${cardClass} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Weekly report</h2>
          <p className="mt-1 text-sm text-slate-600">Week {weekNo} | {coveredPeriod}</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={openWeeklyPreview}
            className="rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            HTML Preview
          </button>
          <button
            type="button"
            onClick={printWeeklyReport}
            disabled={exportingWeeklyDocx}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exportingWeeklyDocx ? 'Exporting DOCX...' : 'Export DOCX'}
          </button>
        </div>
      </div>

      {weeklyExportError ? (
        <div className="mx-5 mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{weeklyExportError}</div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Time Covered</th>
              <th className="px-4 py-3">Work/s Accomplished</th>
              <th className="px-4 py-3">Number of Work-Hours rendered</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {weekEntries.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500">
                  No entries for this week.
                </td>
              </tr>
            ) : (
              weekEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-sm font-medium text-slate-900">{formatDateLong(entry.date)}</td>
                  <td className="px-4 py-3 text-sm text-slate-700">{formatRange(entry.start, entry.end)}</td>
                  <td className="px-4 py-3 text-sm text-slate-700">{entry.desc}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-slate-900">{formatMinutes(entry.minutes)}</td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="bg-slate-50">
            <tr>
              <td className="px-4 py-3 text-sm font-semibold text-slate-900" colSpan={3}>Total Hours</td>
              <td className="px-4 py-3 text-sm font-semibold text-slate-900">{formatMinutes(weeklyTotalMinutes)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {Object.keys(weekTotalsByDate).length ? (
        <div className="border-t border-slate-200 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-900">Daily totals this week</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(weekTotalsByDate)
              .sort(([a], [b]) => (a > b ? 1 : -1))
              .map(([d, total]) => (
                <div key={d} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-xs text-slate-500">{formatDateLong(d)}</p>
                  <p className="text-sm font-semibold text-slate-900">{formatMinutes(total)}</p>
                </div>
              ))}
          </div>
        </div>
      ) : null}
    </section>
  )

  const renderMonthlyView = () => (
    <section className={`${cardClass} px-5 py-5`}>
      <h2 className="text-xl font-semibold text-slate-900">Monthly report</h2>
      <p className="mt-1 text-sm text-slate-600">Month totals with quick export action.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {monthlySummary.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 sm:col-span-2 xl:col-span-3">
            No monthly data yet.
          </p>
        ) : (
          monthlySummary.map(([monthKey, minutes]) => (
            <article key={monthKey} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-base font-semibold text-slate-900">
                {new Date(`${monthKey}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </h3>
              <p className="mt-2 text-sm text-slate-700">Total logged time: {formatMinutes(minutes)}</p>
            </article>
          ))
        )}
      </div>
    </section>
  )

  const renderSettingsView = () => (
    <section className={`${cardClass} px-5 py-5`}>
      <h2 className="text-xl font-semibold text-slate-900">Settings</h2>
      <p className="mt-1 text-sm text-slate-600">Profile and report preferences.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-sm font-semibold text-slate-900">Profile</h3>
          <p className="mt-2 text-sm text-slate-700">Name: {displayName}</p>
          <p className="mt-1 text-sm text-slate-700">Email: {user?.email || 'No email set'}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-sm font-semibold text-slate-900">Preferences</h3>
          <p className="mt-2 text-sm text-slate-700">Default sort: {sort}</p>
          <p className="mt-1 text-sm text-slate-700">Selected date: {date}</p>
        </article>
      </div>
    </section>
  )

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-900 text-sm font-semibold text-white">RS</div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-slate-900">Report System</h1>
              <p className="truncate text-xs text-slate-500">{displayName}</p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 md:flex">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => navigate(tab.path)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  activeTab === tab.key
                    ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => onLogout?.()}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1 md:hidden">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${
                activeTab === tab.key ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="transition-all duration-200 ease-out">
          {activeTab === 'daily' ? renderDailyView() : null}
          {activeTab === 'weekly' ? renderWeeklyView() : null}
          {activeTab === 'monthly' ? renderMonthlyView() : null}
          {activeTab === 'settings' ? renderSettingsView() : null}
        </div>
      </main>
    </div>
  )
}

export default UserWorkspacePage


