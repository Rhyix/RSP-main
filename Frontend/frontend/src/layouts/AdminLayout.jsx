import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'

const AdminLayout = () => {
  const navigate = useNavigate()
  const location = useLocation()

  const adminNavItems = [
    { path: '/admin/dashboard', label: 'Admin Dashboard' },
    { path: '/admin/reports', label: 'All Reports' },
  ]

  return (
    <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
      <Sidebar
        title="Admin Panel"
        items={adminNavItems}
        activePage={location.pathname}
        onSelectPage={(path) => navigate(path)}
      />
      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout
