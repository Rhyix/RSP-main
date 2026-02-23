import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { getUserProfile } from '../../services/profileService'
import { getWeeklyReport } from '../../services/reportService'

const LOCAL_ENTRIES_KEY = 'rsp_user_entries_v1'

const PRINT_PAGE_LAYOUT = {
  pageHeightPx: 1152,
  headerHeightPx: 120,
  footerHeightPx: 70,
  pageContentVerticalPaddingPx: 52,
  staticTopSectionHeightPx: 182,
  tableHeaderHeightPx: 44,
  totalsHeightPx: 36,
  signatureHeightPx: 150,
  safetyBufferPx: 28,
  rowBaseHeightPx: 20,
  lineHeightPx: 16,
  entryGapPx: 6,
  workCharsPerLine: 34,
}

const formatDateLong = (value) => {
  if (!value) return '-'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

const formatTimeCompact = (value) => {
  if (!value || !value.includes(':')) return value || '-'
  const [hourText, minuteText] = value.split(':')
  const hour = Number(hourText)
  const minute = Number(minuteText)
  if (Number.isNaN(hour) || Number.isNaN(minute)) return value
  return `${hour}:${String(minute).padStart(2, '0')}`
}

const formatTimeRange = (start, end) => `${formatTimeCompact(start)} - ${formatTimeCompact(end)}`

const formatDurationTemplate = (minutes) => {
  const total = Number(minutes) || 0
  const hours = Math.floor(total / 60)
  const mins = total % 60

  if (hours === 0) return `${mins} mins`
  if (mins === 0) return `${hours} hour${hours > 1 ? 's' : ''}`
  return `${hours} hour${hours > 1 ? 's' : ''}, ${mins} mins`
}

const formatCoveredPeriod = (start, end) => {
  if (!start || !end) return '-'
  const startDate = new Date(`${start}T00:00:00`)
  const endDate = new Date(`${end}T00:00:00`)
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return '-'

  const startText = startDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
  const endText = endDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
  return `${startText} - ${endText}`
}

const isValidLocalEntry = (entry) => {
  return (
    entry &&
    typeof entry.date === 'string' &&
    typeof entry.start === 'string' &&
    typeof entry.end === 'string' &&
    typeof entry.desc === 'string'
  )
}

const loadLocalEntries = () => {
  try {
    const raw = window.localStorage.getItem(LOCAL_ENTRIES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidLocalEntry)
  } catch {
    return []
  }
}

const estimateWrappedLines = (value, charsPerLine) => {
  const text = String(value || '').trim()
  if (!text) return 1

  return text
    .split('\n')
    .reduce((sum, segment) => sum + Math.max(1, Math.ceil(Math.max(1, segment.trim().length) / charsPerLine)), 0)
}

const splitDateGroup = (dateLabel, entries, maxEntries) => {
  const safeMaxEntries = Math.max(1, Number(maxEntries) || 1)
  const chunks = []

  for (let index = 0; index < entries.length; index += safeMaxEntries) {
    const isContinuation = index > 0
    chunks.push({
      dateLabel: isContinuation ? `${dateLabel} (cont.)` : dateLabel,
      entries: entries.slice(index, index + safeMaxEntries),
    })
  }

  return chunks
}

const estimateRowChunkHeight = (chunk, layout) => {
  const entryCount = Math.max(1, chunk.entries.length)
  const workLines = chunk.entries.reduce(
    (sum, entry) => sum + estimateWrappedLines(`- ${entry.work_accomplished || ''}`, layout.workCharsPerLine),
    0,
  )
  const maxLines = Math.max(entryCount, workLines, 1)
  const gaps = Math.max(0, entryCount - 1) * layout.entryGapPx

  return layout.rowBaseHeightPx + maxLines * layout.lineHeightPx + gaps
}

const buildPagesWithBudget = (groupedRows, rowBudget, layout) => {
  const effectiveBudget = Math.max(layout.rowBaseHeightPx + layout.lineHeightPx, rowBudget)
  const pages = []
  let currentRows = []
  let remainingBudget = effectiveBudget

  const pushCurrentPage = () => {
    pages.push({ rows: currentRows })
    currentRows = []
    remainingBudget = effectiveBudget
  }

  groupedRows.forEach((group) => {
    const baseDateLabel = formatDateLong(group.date)
    let pendingEntries = [...group.entries]
    let isContinuation = false

    while (pendingEntries.length > 0) {
      let fitCount = pendingEntries.length
      let selectedChunk = null

      while (fitCount > 0) {
        const dateLabel = isContinuation ? `${baseDateLabel} (cont.)` : baseDateLabel
        const [candidate] = splitDateGroup(dateLabel, pendingEntries, fitCount)
        const candidateHeight = estimateRowChunkHeight(candidate, layout)

        if (candidateHeight <= remainingBudget) {
          selectedChunk = { ...candidate, estimatedHeight: candidateHeight }
          break
        }

        fitCount -= 1
      }

      if (!selectedChunk) {
        if (currentRows.length > 0) {
          pushCurrentPage()
          continue
        }

        const dateLabel = isContinuation ? `${baseDateLabel} (cont.)` : baseDateLabel
        const [forcedChunk] = splitDateGroup(dateLabel, pendingEntries, 1)
        const forcedHeight = estimateRowChunkHeight(forcedChunk, layout)

        currentRows.push({ ...forcedChunk, estimatedHeight: forcedHeight })
        pendingEntries = pendingEntries.slice(1)
        isContinuation = true
        pushCurrentPage()
        continue
      }

      currentRows.push(selectedChunk)
      remainingBudget -= selectedChunk.estimatedHeight
      pendingEntries = pendingEntries.slice(selectedChunk.entries.length)
      isContinuation = true
    }
  })

  if (currentRows.length > 0 || pages.length === 0) {
    pages.push({ rows: currentRows })
  }

  return pages
}

const chunkGroupedRowsForPages = (groupedRows, layout) => {
  if (!groupedRows.length) {
    return [{ pageIndex: 1, isLast: true, rows: [] }]
  }

  const regularPageRowBudget =
    layout.pageHeightPx -
    layout.headerHeightPx -
    layout.footerHeightPx -
    layout.pageContentVerticalPaddingPx -
    layout.staticTopSectionHeightPx -
    layout.tableHeaderHeightPx -
    layout.safetyBufferPx

  const lastPageRowBudget = regularPageRowBudget - layout.totalsHeightPx - layout.signatureHeightPx

  const regularPages = buildPagesWithBudget(groupedRows, regularPageRowBudget, layout)
  const lastRegularPage = regularPages[regularPages.length - 1]
  const lastPageUsage = lastRegularPage.rows.reduce((sum, row) => sum + (row.estimatedHeight || 0), 0)

  const requiresReserveReflow = lastPageUsage > lastPageRowBudget
  const finalPages = requiresReserveReflow
    ? buildPagesWithBudget(groupedRows, lastPageRowBudget, layout)
    : regularPages

  return finalPages.map((page, index) => ({
    pageIndex: index + 1,
    isLast: index === finalPages.length - 1,
    rows: page.rows,
  }))
}

const UserWeeklyPrintPage = () => {
  const location = useLocation()
  const { weekNo } = useParams()
  const hasAutoPrinted = useRef(false)

  const [profile, setProfile] = useState(null)
  const [weeklyData, setWeeklyData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [weeklyWarning, setWeeklyWarning] = useState('')

  const query = useMemo(() => new URLSearchParams(location.search), [location.search])
  const queryStart = query.get('start')
  const queryEnd = query.get('end')

  useEffect(() => {
    const parsedWeekNo = Number(weekNo)
    if (!Number.isInteger(parsedWeekNo) || parsedWeekNo < 1) {
      setLoading(false)
      setError('Invalid week number in URL.')
      return
    }

    let ignore = false

    const loadData = async () => {
      try {
        setLoading(true)
        setError('')
        setWeeklyWarning('')

        const profileResponse = await getUserProfile()
        if (ignore) return
        setProfile(profileResponse)

        try {
          const weeklyResponse = await getWeeklyReport(parsedWeekNo)
          if (!ignore) {
            setWeeklyData(weeklyResponse)
          }
        } catch (weeklyError) {
          if (!ignore) {
            setWeeklyData(null)
            setWeeklyWarning(
              weeklyError?.response?.data?.detail ||
                weeklyError?.response?.data?.week_no?.[0] ||
                'Weekly API data is unavailable. Showing local preview entries if available.',
            )
          }
        }
      } catch (profileError) {
        if (!ignore) {
          setError(profileError?.response?.data?.detail || 'Failed to load profile and print data.')
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => {
      ignore = true
    }
  }, [weekNo])

  const apiRows = useMemo(() => {
    if (!weeklyData?.grouped_entries_by_date?.length) return []

    const mapped = weeklyData.grouped_entries_by_date
      .flatMap((group) => (group.entries || []).map((entry) => ({ ...entry, source: 'api' })))
      .sort((a, b) => {
        if (a.date !== b.date) return a.date > b.date ? 1 : -1
        return a.start_time > b.start_time ? 1 : -1
      })

    const rangeStart = queryStart || weeklyData?.week_covered_start_date
    const rangeEnd = queryEnd || weeklyData?.week_covered_end_date
    if (!rangeStart || !rangeEnd) return mapped

    return mapped.filter((entry) => entry.date >= rangeStart && entry.date <= rangeEnd)
  }, [weeklyData, queryStart, queryEnd])

  const localRows = useMemo(() => {
    if (typeof window === 'undefined') return []

    const start = queryStart || weeklyData?.week_covered_start_date
    const end = queryEnd || weeklyData?.week_covered_end_date
    if (!start || !end) return []

    return loadLocalEntries()
      .filter((entry) => entry.date >= start && entry.date <= end)
      .map((entry, index) => ({
        id: `local-${index}-${entry.date}-${entry.start}`,
        date: entry.date,
        start_time: entry.start,
        end_time: entry.end,
        work_accomplished: entry.desc,
        duration_minutes: Number(entry.minutes) || 0,
        source: 'local',
      }))
      .sort((a, b) => {
        if (a.date !== b.date) return a.date > b.date ? 1 : -1
        return a.start_time > b.start_time ? 1 : -1
      })
  }, [queryStart, queryEnd, weeklyData?.week_covered_start_date, weeklyData?.week_covered_end_date])

  const rows = apiRows.length > 0 ? apiRows : localRows
  const usingLocalFallback = apiRows.length === 0 && localRows.length > 0

  const groupedRows = useMemo(() => {
    const bucket = new Map()
    rows.forEach((entry) => {
      if (!bucket.has(entry.date)) {
        bucket.set(entry.date, [])
      }
      bucket.get(entry.date).push(entry)
    })
    return Array.from(bucket.entries()).map(([date, entries]) => ({ date, entries }))
  }, [rows])

  const printPages = useMemo(() => {
    if (loading || error) {
      return [{ pageIndex: 1, isLast: true, rows: [] }]
    }
    return chunkGroupedRowsForPages(groupedRows, PRINT_PAGE_LAYOUT)
  }, [loading, error, groupedRows])

  const totalMinutes = useMemo(() => {
    if (apiRows.length > 0 && weeklyData?.totals?.total_minutes !== undefined) {
      return Number(weeklyData.totals.total_minutes) || 0
    }
    return rows.reduce((sum, row) => sum + (Number(row.duration_minutes) || 0), 0)
  }, [apiRows.length, weeklyData?.totals?.total_minutes, rows])

  const displayWeekNo = weeklyData?.week_no ?? Number(weekNo)
  const coveredStart = weeklyData?.week_covered_start_date || queryStart
  const coveredEnd = weeklyData?.week_covered_end_date || queryEnd
  const coveredPeriod = formatCoveredPeriod(coveredStart, coveredEnd)

  const traineeName = profile?.trainee_full_name || '-'
  const traineePosition = profile?.trainee_position || 'Student-Intern'
  const companyAgency = profile?.company_agency || '-'
  const supervisorName = profile?.supervisor_full_name || '-'
  const supervisorPosition = profile?.supervisor_position || '-'

  useEffect(() => {
    const shouldAutoPrint = query.get('autoprint') === '1'
    if (!shouldAutoPrint || loading || error || hasAutoPrinted.current) {
      return
    }

    hasAutoPrinted.current = true
    const timeout = window.setTimeout(() => {
      window.print()
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [loading, error, query])

  return (
    <div className="min-h-screen bg-slate-100 px-3 py-4 text-slate-900 sm:px-6 sm:py-6 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-3 flex w-full max-w-[7.5in] items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Print This Preview
        </button>
      </div>

      <div className="no-print mx-auto mb-4 w-full max-w-[7.5in] rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700">
        This preview is paginated to match print.
      </div>

      <div className="print-root">
        <div className="weekly-print-pages">
          {printPages.map((page) => (
            <section
              key={`page-${page.pageIndex}`}
              className="print-sheet weekly-print-sheet weekly-print-page border border-slate-300 bg-white shadow-sm"
              style={{ fontFamily: "'Bookman Old Style', 'Times New Roman', serif", fontSize: '11pt', lineHeight: 1 }}
            >
              <img src="/print-template/slc-header.png" alt="Saint Louis College header" className="weekly-print-header w-full" />

              <div className="weekly-print-page-content px-8 pb-8 pt-3">
                {page.pageIndex === 1 ? (
                  <>
                    <h1 className="mt-5 text-center text-[11pt] font-bold tracking-wide">WEEKLY WORK REPORT</h1>

                    {loading ? <p className="mt-8 text-center text-sm text-slate-600">Loading weekly report...</p> : null}

                    {!loading && error ? (
                      <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
                    ) : null}

                    {!loading && !error && weeklyWarning && !usingLocalFallback ? (
                      <div className="no-print mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        {weeklyWarning}
                      </div>
                    ) : null}

                    {!loading && !error && usingLocalFallback ? (
                      <div className="no-print mt-4 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700">
                        Preview is showing local entries from your workspace for this selected range.
                      </div>
                    ) : null}

                    {!loading && !error ? (
                      <>
                        <section className="mt-8 font-bold leading-none">
                          <div className="grid grid-cols-[13.5rem_1fr] items-end gap-2">
                            <span>NAME of TRAINEE:</span>
                            <span className="border-b-[3px] border-black pb-0.5 uppercase">{traineeName}</span>
                          </div>
                          <div className="mt-1.5 grid grid-cols-[13.5rem_1fr] items-end gap-2">
                            <span>COMPANY/AGENCY:</span>
                            <span>{companyAgency}</span>
                          </div>
                        </section>

                        <section className="mt-7 grid grid-cols-[1fr_1.6fr] items-center gap-5 font-bold">
                          <p>Week No: {displayWeekNo}</p>
                          <p>
                            Covered Period: <span className="font-bold">{coveredPeriod}</span>
                          </p>
                        </section>
                      </>
                    ) : null}
                  </>
                ) : null}

                {!loading && !error ? (
                  <>
                    <section className={page.pageIndex === 1 ? 'mt-6' : 'mt-2'}>
                      <table className="print-table w-full border-collapse leading-none">
                        <colgroup>
                          <col style={{ width: '18%' }} />
                          <col style={{ width: '23%' }} />
                          <col style={{ width: '39%' }} />
                          <col style={{ width: '20%' }} />
                        </colgroup>
                        <thead>
                          <tr>
                            <th className="border border-black px-2 py-2 text-center font-bold">Date</th>
                            <th className="border border-black px-2 py-2 text-center font-bold">Time Covered</th>
                            <th className="border border-black px-2 py-2 text-center font-bold">Work/s Accomplished</th>
                            <th className="border border-black px-2 py-2 text-center font-bold">Number of Work-Hours rendered</th>
                          </tr>
                        </thead>
                        <tbody>
                          {page.rows.length === 0 ? (
                            <tr>
                              <td className="border border-black px-3 py-5 text-center text-slate-600" colSpan={4}>
                                No entries for this week.
                              </td>
                            </tr>
                          ) : (
                            page.rows.map((chunk, chunkIndex) => {
                              const timeCells = chunk.entries.map((entry) => formatTimeRange(entry.start_time, entry.end_time))
                              const workCells = chunk.entries.map((entry, idx) => <div key={idx}>- {entry.work_accomplished}</div>)
                              const durationCells = chunk.entries.map((entry, idx) => (
                                <div key={idx}>{formatDurationTemplate(entry.duration_minutes)}</div>
                              ))

                              return (
                                <tr key={`${page.pageIndex}-${chunk.dateLabel}-${chunkIndex}`}>
                                  <td className="border border-black px-3 py-3 align-top">{chunk.dateLabel}</td>
                                  <td className="border border-black px-3 py-3 align-top">
                                    <div className="space-y-2">{timeCells.map((text, idx) => <div key={idx}>{text}</div>)}</div>
                                  </td>
                                  <td className="border border-black px-3 py-3 align-top">
                                    <div className="space-y-2">{workCells}</div>
                                  </td>
                                  <td className="border border-black px-3 py-3 align-top text-center">
                                    <div className="space-y-2">{durationCells}</div>
                                  </td>
                                </tr>
                              )
                            })
                          )}
                        </tbody>
                      </table>

                      {page.isLast ? (
                        <div className="mt-3 flex items-center justify-end gap-3 font-bold">
                          <span>Total Hours:</span>
                          <span>{formatDurationTemplate(totalMinutes)}</span>
                        </div>
                      ) : null}
                    </section>

                    {page.isLast ? (
                      <section className="mt-16 grid grid-cols-2 gap-12 text-center">
                        <div className="flex flex-col items-center">
                          <div className="mb-2 w-4/5 border-t-[3px] border-black" />
                          <p className="font-bold uppercase">{supervisorName}</p>
                          <p className="text-sm">{supervisorPosition}</p>
                        </div>
                        <div className="flex flex-col items-center">
                          <div className="mb-2 w-4/5 border-t-[3px] border-black" />
                          <p className="font-bold uppercase">{traineeName}</p>
                          <p className="text-sm">{traineePosition}</p>
                        </div>
                      </section>
                    ) : null}
                  </>
                ) : null}
              </div>

              <div className="weekly-print-footer-wrap mt-auto px-8 pb-6">
                <img src="/print-template/slc-footer.png" alt="Saint Louis College footer" className="weekly-print-footer w-full" />
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

export default UserWeeklyPrintPage
