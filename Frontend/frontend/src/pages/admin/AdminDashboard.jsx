import SummaryCard from '../../components/reports/SummaryCard'
import useReports from '../../hooks/useReports'

const AdminDashboard = () => {
  const daily = useReports('daily')
  const weekly = useReports('weekly')
  const monthly = useReports('monthly')

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-slate-900">Admin Dashboard</h2>
      <div className="grid gap-4 md:grid-cols-3">
        <SummaryCard title="Daily Reports" value={daily.reports.length} />
        <SummaryCard title="Weekly Reports" value={weekly.reports.length} />
        <SummaryCard title="Monthly Reports" value={monthly.reports.length} />
      </div>
    </section>
  )
}

export default AdminDashboard
