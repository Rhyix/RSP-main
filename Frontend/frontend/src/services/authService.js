import api from '../api/axios'

const TOKEN_KEY = 'rsp_token'
const USER_KEY = 'rsp_user'

export const persistSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
  api.defaults.headers.common.Authorization = `Token ${token}`
}

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  delete api.defaults.headers.common.Authorization
}

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY)

export const getStoredUser = () => {
  try {
    const value = localStorage.getItem(USER_KEY)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

export const loginUser = async ({ identifier, password }) => {
  const response = await api.post('/auth/login/', { identifier, password })
  return response.data
}

export const signupUser = async ({ email, password, confirm_password, first_name, last_name }) => {
  const response = await api.post('/auth/signup/', {
    email,
    password,
    confirm_password,
    first_name,
    last_name,
  })
  return response.data
}

export const loginWithGoogle = async (idToken) => {
  const response = await api.post('/auth/google/', { id_token: idToken })
  return response.data
}

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me/')
  return response.data
}

export const logoutUser = async () => {
  const response = await api.post('/auth/logout/')
  return response.data
}
