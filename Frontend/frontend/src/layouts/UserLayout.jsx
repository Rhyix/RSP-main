import { Outlet } from 'react-router-dom'

const UserLayout = ({ onLogout }) => {
  return <Outlet context={{ onLogout }} />
}

export default UserLayout
