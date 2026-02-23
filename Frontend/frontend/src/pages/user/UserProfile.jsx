import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { getStoredUser } from '../../services/authService'
import { getUserProfile, saveUserProfile } from '../../services/profileService'

const tabs = [
  { key: 'daily', label: 'Daily', path: '/user/daily' },
  { key: 'weekly', label: 'Weekly', path: '/user/weekly' },
  { key: 'monthly', label: 'Monthly', path: '/user/monthly' },
  { key: 'profile', label: 'Profile', path: '/user/profile' },
  { key: 'settings', label: 'Settings', path: '/user/settings' },
]

const initialForm = {
  trainee_full_name: '',
  trainee_position: 'Student-Intern',
  company_agency: '',
  supervisor_full_name: '',
  supervisor_position: '',
  ojt_start_date: '',
  starting_week_no: 1,
}

const requiredFieldLabels = {
  trainee_full_name: 'Trainee full name',
  company_agency: 'Company/agency',
  supervisor_full_name: 'Supervisor full name',
  supervisor_position: 'Supervisor position',
  ojt_start_date: 'OJT start date',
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

const UserProfile = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { onLogout } = useOutletContext() || {}

  const user = getStoredUser()
  const displayName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.email || 'User'
  const activeTab = 'profile'

  const requiredSetup = Boolean(location.state?.requiredSetup)
  const redirectTo = location.state?.from || '/user/daily'

  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [savedToast, setSavedToast] = useState(false)
  const [profileWasIncomplete, setProfileWasIncomplete] = useState(false)

  useEffect(() => {
    let ignore = false

    const loadProfile = async () => {
      try {
        setLoading(true)
        const data = await getUserProfile()
        if (ignore) return

        setProfileWasIncomplete(!isProfileComplete(data))

        setForm({
          trainee_full_name: data.trainee_full_name || '',
          trainee_position: data.trainee_position || 'Student-Intern',
          company_agency: data.company_agency || '',
          supervisor_full_name: data.supervisor_full_name || '',
          supervisor_position: data.supervisor_position || '',
          ojt_start_date: data.ojt_start_date || '',
          starting_week_no: data.starting_week_no || 1,
        })
      } catch {
        if (!ignore) {
          setError('Unable to load profile.')
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadProfile()
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    if (!savedToast) return undefined
    const timeout = window.setTimeout(() => setSavedToast(false), 2000)
    return () => window.clearTimeout(timeout)
  }, [savedToast])

  const hasValidationErrors = useMemo(() => Object.keys(fieldErrors).length > 0, [fieldErrors])

  const onChange = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  const validate = () => {
    const errors = {}

    Object.entries(requiredFieldLabels).forEach(([field, label]) => {
      const value = form[field]
      if (value === null || value === undefined || String(value).trim() === '') {
        errors[field] = `${label} is required.`
      }
    })

    const weekNo = Number(form.starting_week_no)
    if (!Number.isInteger(weekNo) || weekNo < 1) {
      errors.starting_week_no = 'Starting week no must be at least 1.'
    }

    return errors
  }

  const parseApiFieldErrors = (apiError) => {
    const data = apiError?.response?.data
    if (!data || typeof data !== 'object') return {}

    const next = {}
    Object.keys(data).forEach((field) => {
      const value = data[field]
      if (Array.isArray(value) && value.length > 0) {
        next[field] = value[0]
      } else if (typeof value === 'string') {
        next[field] = value
      }
    })
    return next
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const validationErrors = validate()
    setFieldErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      return
    }

    try {
      setSaving(true)
      await saveUserProfile({
        ...form,
        starting_week_no: Number(form.starting_week_no),
      })
      setSavedToast(true)

      if (requiredSetup || profileWasIncomplete) {
        navigate(redirectTo, { replace: true })
      }
    } catch (apiError) {
      const apiFieldErrors = parseApiFieldErrors(apiError)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      }
      setError(apiError?.response?.data?.detail || 'Unable to save profile.')
    } finally {
      setSaving(false)
    }
  }

  const inputClass = (field) =>
    `w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-4 ${
      fieldErrors[field]
        ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
        : 'border-slate-300 focus:border-slate-500 focus:ring-slate-200'
    }`

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-900 text-sm font-semibold text-white">RS</div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-slate-900">Report System</h1>
              <p className="truncate text-xs text-slate-500">{displayName}</p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 md:flex">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => navigate(tab.path)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  activeTab === tab.key
                    ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => onLogout?.()}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1 md:hidden">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${
                activeTab === tab.key ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {requiredSetup ? (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Complete your profile setup to continue.
          </div>
        ) : null}

        {savedToast ? (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
            Saved
          </div>
        ) : null}

        <section className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <header className="mb-4">
            <h2 className="text-2xl font-semibold text-slate-900">Profile</h2>
            <p className="text-sm text-slate-600">Set your trainee information for weekly report generation and printing.</p>
          </header>

          {loading ? <p className="text-sm text-slate-500">Loading profile...</p> : null}

          {!loading ? (
            <form className="space-y-4" onSubmit={onSubmit}>
              {error ? <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Trainee Full Name *</span>
                <input
                  type="text"
                  value={form.trainee_full_name}
                  onChange={(event) => onChange('trainee_full_name', event.target.value)}
                  className={inputClass('trainee_full_name')}
                />
                {fieldErrors.trainee_full_name ? <p className="mt-1 text-xs text-red-600">{fieldErrors.trainee_full_name}</p> : null}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Trainee Position</span>
                <input
                  type="text"
                  value={form.trainee_position}
                  onChange={(event) => onChange('trainee_position', event.target.value)}
                  className={inputClass('trainee_position')}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Company / Agency *</span>
                <input
                  type="text"
                  value={form.company_agency}
                  onChange={(event) => onChange('company_agency', event.target.value)}
                  className={inputClass('company_agency')}
                />
                {fieldErrors.company_agency ? <p className="mt-1 text-xs text-red-600">{fieldErrors.company_agency}</p> : null}
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Supervisor Full Name *</span>
                  <input
                    type="text"
                    value={form.supervisor_full_name}
                    onChange={(event) => onChange('supervisor_full_name', event.target.value)}
                    className={inputClass('supervisor_full_name')}
                  />
                  {fieldErrors.supervisor_full_name ? (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.supervisor_full_name}</p>
                  ) : null}
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Supervisor Position *</span>
                  <input
                    type="text"
                    value={form.supervisor_position}
                    onChange={(event) => onChange('supervisor_position', event.target.value)}
                    className={inputClass('supervisor_position')}
                  />
                  {fieldErrors.supervisor_position ? <p className="mt-1 text-xs text-red-600">{fieldErrors.supervisor_position}</p> : null}
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">OJT Start Date *</span>
                  <input
                    type="date"
                    value={form.ojt_start_date}
                    onChange={(event) => onChange('ojt_start_date', event.target.value)}
                    className={inputClass('ojt_start_date')}
                  />
                  {fieldErrors.ojt_start_date ? <p className="mt-1 text-xs text-red-600">{fieldErrors.ojt_start_date}</p> : null}
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Starting Week No</span>
                  <input
                    type="number"
                    min={1}
                    value={form.starting_week_no}
                    onChange={(event) => onChange('starting_week_no', event.target.value)}
                    className={inputClass('starting_week_no')}
                  />
                  {fieldErrors.starting_week_no ? <p className="mt-1 text-xs text-red-600">{fieldErrors.starting_week_no}</p> : null}
                </label>
              </div>

              <button
                type="submit"
                disabled={saving || hasValidationErrors}
                className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save profile'}
              </button>
            </form>
          ) : null}
        </section>
      </main>
    </div>
  )
}

export default UserProfile
