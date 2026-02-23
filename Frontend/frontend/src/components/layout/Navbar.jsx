const Navbar = ({ role, user, onLogout }) => {
  return (
    <header className="border-b border-slate-200 bg-white px-6 py-4">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Report Accomplishment</h1>
          <p className="text-xs text-slate-500">
            Signed in as <span className="font-semibold text-slate-700">{user?.email || user?.username}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
            {role}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  )
}

export default Navbar
