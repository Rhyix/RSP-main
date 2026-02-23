import ReportForm from '../components/reports/ReportForm'
import ReportList from '../components/reports/ReportList'
import SummaryCard from '../components/reports/SummaryCard'
import useReports from '../hooks/useReports'

const Dashboard = () => {
  const { reports, loading, error, addReport } = useReports('daily')

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <SummaryCard title="Total Reports" value={reports.length} />
        <SummaryCard title="This Week" value={reports.length} />
        <SummaryCard title="This Month" value={reports.length} />
      </section>

      <ReportForm onSubmit={addReport} />

      {loading && <p className="text-sm text-slate-500">Loading reports...</p>}
      {error && <p className="text-sm text-amber-600">{error}</p>}
      <ReportList reports={reports} />
    </div>
  )
}

export default Dashboard
