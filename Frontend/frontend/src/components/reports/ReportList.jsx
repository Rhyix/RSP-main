import ReportCard from './ReportCard'

const ReportList = ({ reports }) => {
  if (!reports.length) {
    return <p className="text-sm text-slate-500">No reports available.</p>
  }

  return (
    <div className="grid gap-3">
      {reports.map((report) => (
        <ReportCard key={report.id} report={report} />
      ))}
    </div>
  )
}

export default ReportList
