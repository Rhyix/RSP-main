import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  timeout: 10000,
})

const token = localStorage.getItem('rsp_token')
if (token) {
  api.defaults.headers.common.Authorization = `Token ${token}`
}

export default api
