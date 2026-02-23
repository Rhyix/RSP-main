import api from '../api/axios'

export const getReports = async (period = 'daily') => {
  const response = await api.get('/reports/', { params: { period } })
  return response.data
}

export const createReport = async (payload) => {
  const response = await api.post('/reports/', payload)
  return response.data
}

const getAuthHeaders = () => {
  const token = localStorage.getItem('rsp_token')
  if (!token) {
    return {}
  }

  // JWT pattern placeholder: use Bearer for JWTs, fallback to Token for current DRF token auth.
  const authValue = token.startsWith('eyJ') ? `Bearer ${token}` : `Token ${token}`
  return { Authorization: authValue }
}

export const getWeeklyReport = async (weekNo) => {
  const response = await api.get('/reports/weekly/', {
    params: { week_no: weekNo },
    headers: getAuthHeaders(),
  })
  return response.data
}

const parseFilenameFromContentDisposition = (headerValue) => {
  if (!headerValue || typeof headerValue !== 'string') return null

  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].replace(/["']/g, ''))
    } catch {
      return utf8Match[1].replace(/["']/g, '')
    }
  }

  const plainMatch = headerValue.match(/filename=([^;]+)/i)
  if (!plainMatch?.[1]) return null
  return plainMatch[1].trim().replace(/^["']|["']$/g, '')
}

export const exportWeeklyReportDocx = async (weekNo) => {
  const response = await api.get('/reports/weekly/export/docx/', {
    params: { week_no: weekNo },
    headers: getAuthHeaders(),
    responseType: 'blob',
  })

  const filename =
    parseFilenameFromContentDisposition(response.headers?.['content-disposition']) ||
    `weekly-work-report-week-${weekNo}.docx`

  return { blob: response.data, filename }
}
