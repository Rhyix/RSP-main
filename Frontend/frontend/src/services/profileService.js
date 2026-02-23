import api from '../api/axios'

const getAuthHeaders = () => {
  const token = localStorage.getItem('rsp_token')
  if (!token) {
    return {}
  }

  // JWT pattern placeholder: use Bearer for JWTs, fallback to Token for current DRF token auth.
  const authValue = token.startsWith('eyJ') ? `Bearer ${token}` : `Token ${token}`
  return { Authorization: authValue }
}

export const getUserProfile = async () => {
  const response = await api.get('/auth/profile/', {
    headers: getAuthHeaders(),
  })
  return response.data
}

export const saveUserProfile = async (payload) => {
  const response = await api.put('/auth/profile/', payload, {
    headers: getAuthHeaders(),
  })
  return response.data
}
