import { useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/layout/Navbar'
import AdminLayout from './layouts/AdminLayout'
import UserLayout from './layouts/UserLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminReports from './pages/admin/AdminReports'
import LoginPage from './pages/auth/LoginPage'
import UserDailyReport from './pages/user/UserDailyReport'
import UserDashboard from './pages/user/UserDashboard'
import UserMonthlyReport from './pages/user/UserMonthlyReport'
import UserProfile from './pages/user/UserProfile'
import UserWeeklyPrintPage from './pages/user/UserWeeklyPrintPage'
import UserSettings from './pages/user/UserSettings'
import UserWeeklyReport from './pages/user/UserWeeklyReport'
import {
  clearSession,
  getCurrentUser,
  getStoredToken,
  getStoredUser,
  loginUser,
  loginWithGoogle,
  logoutUser,
  persistSession,
  signupUser,
} from './services/authService'
import { getUserProfile } from './services/profileService'

const LoadingScreen = () => {
  return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">Loading...</div>
}

const requiredProfileFields = [
  'trainee_full_name',
  'company_agency',
  'supervisor_full_name',
  'supervisor_position',
  'ojt_start_date',
]

const isProfileComplete = (profile) => {
  if (!profile || typeof profile !== 'object') return false
  return requiredProfileFields.every((key) => {
    const value = profile[key]
    return value !== null && value !== undefined && String(value).trim() !== ''
  })
}

function App() {
  const [authChecked, setAuthChecked] = useState(false)
  const [user, setUser] = useState(getStoredUser())

  useEffect(() => {
    const token = getStoredToken()

    if (!token) {
      setUser(null)
      setAuthChecked(true)
      return
    }

    getCurrentUser()
      .then((currentUser) => {
        persistSession(token, currentUser)
        setUser(currentUser)
      })
      .catch(() => {
        clearSession()
        setUser(null)
      })
      .finally(() => {
        setAuthChecked(true)
      })
  }, [])

  const handleAuthSuccess = (data) => {
    persistSession(data.token, data.user)
    setUser(data.user)
  }

  const handleLogin = async (payload) => {
    const data = await loginUser(payload)
    handleAuthSuccess(data)
  }

  const handleSignup = async (payload) => {
    const data = await signupUser(payload)
    handleAuthSuccess(data)
  }

  const handleGoogleLogin = async (idToken) => {
    const data = await loginWithGoogle(idToken)
    handleAuthSuccess(data)
  }

  const handleLogout = async () => {
    try {
      await logoutUser()
    } catch {
      // ignore logout errors and clear client session anyway
    }

    clearSession()
    setUser(null)
  }

  const homeRoute = useMemo(() => {
    return user?.role === 'admin' ? '/admin/dashboard' : '/user/dashboard'
  }, [user])

  const googleEnabled = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)

  if (!authChecked) {
    return <LoadingScreen />
  }

  const RequireAuth = ({ children }) => {
    if (!user) {
      return <Navigate to="/login" replace />
    }

    return children
  }

  const RequireRole = ({ expectedRole, children }) => {
    if (!user) {
      return <Navigate to="/login" replace />
    }

    if (user.role !== expectedRole) {
      return <Navigate to={homeRoute} replace />
    }

    return children
  }

  const RequireUserProfile = ({ children }) => {
    const location = useLocation()
    const [loadingProfile, setLoadingProfile] = useState(true)
    const [profileComplete, setProfileComplete] = useState(false)

    useEffect(() => {
      let ignore = false

      const checkProfile = async () => {
        if (!user || user.role !== 'user') {
          setProfileComplete(true)
          setLoadingProfile(false)
          return
        }

        try {
          setLoadingProfile(true)
          const profile = await getUserProfile()
          if (!ignore) {
            setProfileComplete(isProfileComplete(profile))
          }
        } catch {
          if (!ignore) {
            setProfileComplete(false)
          }
        } finally {
          if (!ignore) {
            setLoadingProfile(false)
          }
        }
      }

      checkProfile()
      return () => {
        ignore = true
      }
    }, [location.pathname, user])

    if (loadingProfile) {
      return <LoadingScreen />
    }

    const onProfileRoute = location.pathname.startsWith('/user/profile')
    if (!profileComplete && !onProfileRoute) {
      return <Navigate to="/user/profile" replace state={{ requiredSetup: true, from: location.pathname }} />
    }

    return children
  }

  const AdminShell = () => {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Navbar role="admin" user={user} onLogout={handleLogout} />
        <AdminLayout />
      </div>
    )
  }

  const UserShell = () => {
    return <UserLayout onLogout={handleLogout} />
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? homeRoute : '/login'} replace />} />

      <Route
        path="/login"
        element={
          user ? (
            <Navigate to={homeRoute} replace />
          ) : (
            <LoginPage
              onLogin={handleLogin}
              onSignup={handleSignup}
              onGoogleLogin={handleGoogleLogin}
              googleEnabled={googleEnabled}
            />
          )
        }
      />

      <Route
        path="/admin"
        element={
          <RequireAuth>
            <RequireRole expectedRole="admin">
              <AdminShell />
            </RequireRole>
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="reports" element={<AdminReports />} />
      </Route>

      <Route
        path="/user"
        element={
          <RequireAuth>
            <RequireRole expectedRole="user">
              <RequireUserProfile>
                <UserShell />
              </RequireUserProfile>
            </RequireRole>
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<UserDashboard />} />
        <Route path="daily" element={<UserDailyReport />} />
        <Route path="weekly" element={<UserWeeklyReport />} />
        <Route path="monthly" element={<UserMonthlyReport />} />
        <Route path="profile" element={<UserProfile />} />
        <Route path="settings" element={<UserSettings />} />
      </Route>

      <Route
        path="/print/weekly/:weekNo"
        element={
          <RequireAuth>
            <RequireRole expectedRole="user">
              <RequireUserProfile>
                <UserWeeklyPrintPage />
              </RequireUserProfile>
            </RequireRole>
          </RequireAuth>
        }
      />

      <Route path="*" element={<Navigate to={user ? homeRoute : '/login'} replace />} />
    </Routes>
  )
}

export default App
