const Sidebar = ({ title, items, onSelectPage, activePage }) => {
  return (
    <aside className="w-full border-r border-slate-200 bg-white p-4 md:w-64">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <nav className="space-y-2">
        {items.map((item) => {
          const isActive = activePage === item.path

          return (
            <button
              key={item.path}
              onClick={() => onSelectPage(item.path)}
              className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium ${
                isActive ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}

export default Sidebar
