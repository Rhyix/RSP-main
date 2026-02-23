import { useState } from 'react'
import Button from '../ui/Button'
import Input from '../ui/Input'

const ReportForm = ({ onSubmit }) => {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!title.trim() || !description.trim()) return

    onSubmit({
      title,
      description,
      updated_at: new Date().toISOString(),
    })

    setTitle('')
    setDescription('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What did you accomplish?" />
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Description</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          placeholder="Describe your accomplishment"
        />
      </label>
      <Button type="submit">Save Report</Button>
    </form>
  )
}

export default ReportForm
