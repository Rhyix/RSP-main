import { useEffect, useMemo, useRef, useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import ParticleBackground from '../../components/effects/ParticleBackground'

const PASSWORD_RULES = [
  {
    key: 'length',
    label: 'At least 8 characters',
    test: (value) => value.length >= 8,
  },
  {
    key: 'upper',
    label: 'One uppercase letter',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    key: 'number',
    label: 'One number',
    test: (value) => /[0-9]/.test(value),
  },
  {
    key: 'special',
    label: 'One special character',
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
]

const EyeIcon = ({ open }) => {
  if (open) {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 5C7.1 5 2.9 7.9 1 12c1.9 4.1 6.1 7 11 7s9.1-2.9 11-7c-1.9-4.1-6.1-7-11-7zm0 11.5A4.5 4.5 0 1112 7a4.5 4.5 0 010 9.5z"
        />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="currentColor"
        d="M2.7 2.7l18.6 18.6-1.4 1.4-3.2-3.2c-1.4.6-3 .9-4.7.9-4.9 0-9.1-2.9-11-7 1-2.1 2.6-3.9 4.6-5.1L1.3 4.1l1.4-1.4zm7.2 7.2a3.5 3.5 0 004.9 4.9l-4.9-4.9zm2.1-3.4c4.9 0 9.1 2.9 11 7-.7 1.5-1.8 2.8-3.1 3.9l-2-2c.3-.6.5-1.3.5-2a4.5 4.5 0 00-4.5-4.5c-.7 0-1.4.2-2 .5l-2-2a11.3 11.3 0 012.1-.2z"
      />
    </svg>
  )
}

const CheckItem = ({ ok, label }) => {
  return (
    <li className={`flex items-center gap-2 text-xs ${ok ? 'text-emerald-700' : 'text-slate-500'}`}>
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[10px] font-bold ${
          ok ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-300 text-slate-400'
        }`}
      >
        {ok ? '✓' : '•'}
      </span>
      {label}
    </li>
  )
}

const readErrorMessage = (error) => {
  const data = error?.response?.data
  if (!data) {
    return 'Unable to complete request. Please try again.'
  }

  if (typeof data.detail === 'string') {
    return data.detail
  }

  const orderedKeys = ['email', 'password', 'confirm_password', 'non_field_errors']
  for (const key of orderedKeys) {
    const value = data[key]
    if (Array.isArray(value) && value.length) {
      return value.join(' ')
    }
    if (typeof value === 'string' && value) {
      return value
    }
  }

  return 'Unable to complete request. Please try again.'
}

const LoginPage = ({ onLogin, onSignup, onGoogleLogin, googleEnabled }) => {
  const [mode, setMode] = useState('signin')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleWidth, setGoogleWidth] = useState(0)
  const isSignup = mode === 'signup'
  const googleWrapRef = useRef(null)

  const title = useMemo(() => {
    return isSignup ? 'Create your account' : 'Access your workspace'
  }, [isSignup])

  const passwordChecks = useMemo(() => {
    return PASSWORD_RULES.map((rule) => ({ key: rule.key, label: rule.label, ok: rule.test(password) }))
  }, [password])

  const allPasswordChecksPass = useMemo(() => {
    return passwordChecks.every((rule) => rule.ok)
  }, [passwordChecks])

  const confirmPasswordValid = useMemo(() => {
    return confirmPassword.length > 0 && confirmPassword === password
  }, [confirmPassword, password])

  const signupReady = useMemo(() => {
    return identifier.trim().length > 0 && allPasswordChecksPass && confirmPasswordValid
  }, [identifier, allPasswordChecksPass, confirmPasswordValid])

  useEffect(() => {
    const element = googleWrapRef.current
    if (!element || isSignup) {
      return undefined
    }

    const setWidth = () => {
      setGoogleWidth(Math.max(240, Math.floor(element.clientWidth)))
    }

    setWidth()

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(setWidth)
      observer.observe(element)
      return () => observer.disconnect()
    }

    window.addEventListener('resize', setWidth)
    return () => window.removeEventListener('resize', setWidth)
  }, [isSignup])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (mode === 'signup' && !signupReady) {
      setError('Please satisfy all password requirements and confirm your password.')
      return
    }

    setLoading(true)

    try {
      if (mode === 'signup') {
        await onSignup({
          email: identifier,
          password,
          confirm_password: confirmPassword,
          first_name: firstName,
          last_name: lastName,
        })
      } else {
        await onLogin({ identifier, password })
      }
    } catch (requestError) {
      setError(readErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSuccess = async (credentialResponse) => {
    const idToken = credentialResponse?.credential
    if (!idToken) {
      setError('Google login did not return a credential token.')
      return
    }

    setError('')
    setLoading(true)

    try {
      await onGoogleLogin(idToken)
    } catch (requestError) {
      setError(readErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleUnavailable = () => {
    setError('Google sign-in is not configured yet. Set VITE_GOOGLE_CLIENT_ID in frontend .env.')
  }

  const toggleMode = () => {
    setError('')
    setMode(mode === 'signup' ? 'signin' : 'signup')
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  return (
    <div
      className="relative flex h-[100dvh] items-center justify-center overflow-hidden bg-slate-100 px-4 py-4 sm:py-6"
    >
      <ParticleBackground />
      <div className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.0)_0%,rgba(241,245,249,0.04)_45%,rgba(241,245,249,0.12)_100%)]" />

      <div
        className={`relative z-10 w-full rounded-3xl border border-white/90 bg-white/85 shadow-[0_20px_70px_-20px_rgba(12,74,110,0.22)] backdrop-blur-xl transition-all duration-300 ease-out ${
          isSignup ? 'max-w-[640px] p-5 sm:p-6' : 'max-w-md p-8'
        }`}
      >
        <div className={`text-center transition-all duration-300 ${isSignup ? 'mb-4' : 'mb-8'}`}>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">Report System</p>
          <h1 className={`font-semibold tracking-tight text-slate-900 ${isSignup ? 'mt-2 text-2xl' : 'mt-3 text-3xl'}`}>
            {title}
          </h1>
          <p className={`text-sm text-slate-600 ${isSignup ? 'mt-1.5' : 'mt-2'}`}>
            {mode === 'signup'
              ? 'Sign up to access your report workspace.'
              : 'Sign in to continue to your professional workspace.'}
          </p>
        </div>

        <div className={`flex justify-center transition-all duration-300 ${isSignup ? 'mb-4' : 'mb-6'}`}>
          {googleEnabled ? (
            <div
              ref={googleWrapRef}
              className={`w-full ${isSignup ? 'max-w-[320px]' : ''} [&>div]:w-full [&_iframe]:!w-full`}
            >
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google login failed to start. Please try again.')}
                size="large"
                text={mode === 'signup' ? 'signup_with' : 'continue_with'}
                theme="outline"
                shape="pill"
                width={isSignup ? '320' : String(googleWidth || 360)}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleUnavailable}
              className={`w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 ${
                isSignup ? 'max-w-[320px]' : ''
              }`}
            >
              Continue with Google
            </button>
          )}
        </div>

        <div className={`flex items-center gap-3 transition-all duration-300 ${isSignup ? 'my-4' : 'my-6'}`}>
          <span className="h-px flex-1 bg-slate-200" />
          <span className="text-xs uppercase tracking-[0.16em] text-slate-500">or</span>
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        {error ? (
          <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        ) : null}

        <form className={`transition-all duration-300 ${isSignup ? 'space-y-3' : 'space-y-4'}`} onSubmit={handleSubmit}>
          {mode === 'signup' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                First Name
                <input
                  type="text"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="John"
                  className={`mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition-all duration-300 placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100 ${
                    isSignup ? 'py-2' : 'py-2.5'
                  }`}
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Last Name
                <input
                  type="text"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder="Doe"
                  className={`mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition-all duration-300 placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100 ${
                    isSignup ? 'py-2' : 'py-2.5'
                  }`}
                />
              </label>
            </div>
          ) : null}

          <label className="block text-sm font-medium text-slate-700">
            {mode === 'signup' ? 'Email' : 'Email or Username'}
            <input
              type={mode === 'signup' ? 'email' : 'text'}
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder={mode === 'signup' ? 'you@company.com' : 'you@company.com or username'}
              required
              className={`mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition-all duration-300 placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100 ${
                isSignup ? 'py-2' : 'py-2.5'
              }`}
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Password
            <div className="relative mt-1.5">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                minLength={8}
                className={`w-full rounded-xl border border-slate-300 bg-white px-3 pr-11 text-sm text-slate-900 outline-none transition-all duration-300 placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100 ${
                  isSignup ? 'py-2' : 'py-2.5'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                onMouseDown={(event) => event.preventDefault()}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-700"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>
          </label>

          {mode === 'signup' ? (
            <label className="block text-sm font-medium text-slate-700">
              Confirm Password
              <div className="relative mt-1.5">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Confirm your password"
                  required
                  minLength={8}
                  className={`w-full rounded-xl border bg-white px-3 pr-11 text-sm text-slate-900 outline-none transition-all duration-300 placeholder:text-slate-400 focus:ring-4 ${
                    isSignup ? 'py-2' : 'py-2.5'
                  } ${
                    confirmPassword.length === 0
                      ? 'border-slate-300 focus:border-sky-500 focus:ring-sky-100'
                      : confirmPasswordValid
                        ? 'border-emerald-400 focus:border-emerald-500 focus:ring-emerald-100'
                        : 'border-red-300 focus:border-red-400 focus:ring-red-100'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((current) => !current)}
                  onMouseDown={(event) => event.preventDefault()}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-700"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  aria-pressed={showConfirmPassword}
                >
                  <EyeIcon open={showConfirmPassword} />
                </button>
              </div>
              <p className={`mt-1 text-xs ${confirmPasswordValid ? 'text-emerald-700' : 'text-slate-500'}`}>
                {confirmPassword.length === 0
                  ? 'Re-enter your password to confirm.'
                  : confirmPasswordValid
                    ? 'Passwords match.'
                    : 'Passwords do not match.'}
              </p>
            </label>
          ) : null}

          {mode === 'signup' ? (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <ul className="space-y-1">
                {passwordChecks.map((rule) => (
                  <CheckItem key={rule.key} ok={rule.ok} label={rule.label} />
                ))}
              </ul>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading || (mode === 'signup' && !signupReady)}
            className={`w-full rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-all duration-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70 ${
              isSignup ? 'py-2.5' : 'py-3'
            }`}
          >
            {loading ? 'Please wait...' : mode === 'signup' ? 'Sign up' : 'Sign in'}
          </button>
        </form>

        <p className={`text-center text-sm text-slate-600 ${isSignup ? 'mt-4' : 'mt-5'}`}>
          {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button type="button" onClick={toggleMode} className="font-semibold text-sky-700 hover:text-sky-800">
            {mode === 'signup' ? 'Sign in' : 'Sign up'}
          </button>
        </p>
      </div>
    </div>
  )
}

export default LoginPage





