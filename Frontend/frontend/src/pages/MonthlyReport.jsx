import ReportList from '../components/reports/ReportList'
import useReports from '../hooks/useReports'

const MonthlyReport = () => {
  const { reports, loading, error } = useReports('monthly')

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-slate-900">Monthly Report</h2>
      {loading && <p className="text-sm text-slate-500">Loading...</p>}
      {error && <p className="text-sm text-amber-600">{error}</p>}
      <ReportList reports={reports} />
    </section>
  )
}

export default MonthlyReport
