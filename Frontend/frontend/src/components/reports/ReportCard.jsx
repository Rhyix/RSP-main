import { formatTime } from '../../utils/formatTime'

const ReportCard = ({ report }) => {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <h4 className="font-semibold text-slate-900">{report.title}</h4>
      <p className="mt-1 text-sm text-slate-600">{report.description}</p>
      <p className="mt-3 text-xs text-slate-500">Updated: {formatTime(report.updated_at)}</p>
    </article>
  )
}

export default ReportCard
