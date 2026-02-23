import { useState } from 'react'
import ReportList from '../../components/reports/ReportList'
import useReports from '../../hooks/useReports'

const AdminReports = () => {
  const [period, setPeriod] = useState('daily')
  const { reports, loading, error } = useReports(period)

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900">All Reports</h2>
        <select
          value={period}
          onChange={(event) => setPeriod(event.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading...</p>}
      {error && <p className="text-sm text-amber-600">{error}</p>}
      <ReportList reports={reports} />
    </section>
  )
}

export default AdminReports
