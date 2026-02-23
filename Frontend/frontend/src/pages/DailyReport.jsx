import ReportForm from '../components/reports/ReportForm'
import ReportList from '../components/reports/ReportList'
import useReports from '../hooks/useReports'

const DailyReport = () => {
  const { reports, loading, error, addReport } = useReports('daily')

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-slate-900">Daily Report</h2>
      <ReportForm onSubmit={addReport} />
      {loading && <p className="text-sm text-slate-500">Loading...</p>}
      {error && <p className="text-sm text-amber-600">{error}</p>}
      <ReportList reports={reports} />
    </section>
  )
}

export default DailyReport
