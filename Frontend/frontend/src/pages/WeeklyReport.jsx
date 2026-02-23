import ReportList from '../components/reports/ReportList'
import useReports from '../hooks/useReports'

const WeeklyReport = () => {
  const { reports, loading, error } = useReports('weekly')

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-slate-900">Weekly Report</h2>
      {loading && <p className="text-sm text-slate-500">Loading...</p>}
      {error && <p className="text-sm text-amber-600">{error}</p>}
      <ReportList reports={reports} />
    </section>
  )
}

export default WeeklyReport
