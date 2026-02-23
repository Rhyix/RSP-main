import { useEffect, useState } from 'react'
import { createReport, getReports } from '../services/reportService'

const useReports = (period = 'daily') => {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false

    const load = async () => {
      try {
        setLoading(true)
        const data = await getReports(period)
        if (!ignore) {
          setReports(Array.isArray(data) ? data : [])
          setError('')
        }
      } catch {
        if (!ignore) {
          setError('Unable to load reports. Showing local data only.')
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [period])

  const addReport = async (payload) => {
    try {
      const created = await createReport(payload)
      setReports((current) => [created, ...current])
    } catch {
      const fallback = { ...payload, id: Date.now() }
      setReports((current) => [fallback, ...current])
    }
  }

  return { reports, loading, error, addReport }
}

export default useReports
