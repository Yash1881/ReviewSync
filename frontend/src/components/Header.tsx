import { Link, NavLink } from 'react-router-dom'
import type { User } from '../lib/types'

type Props = { user: User | null; onLogin: () => void; onLogout: () => void }

function Header({ user, onLogin, onLogout }: Props) {
  return (
    <header className="header">
      <Link to="/" className="brand">ReviewSync</Link>
      <nav>
        <NavLink to="/history" className="nav-link">History</NavLink>
        {user ? (
          <>
            <div className="user">
              <img src={user.avatar_url} alt="" />
              <span>{user.login}</span>
            </div>
            <button className="btn" onClick={onLogout}>Sign out</button>
          </>
        ) : (
          <button className="btn" onClick={onLogin}>Sign in with GitHub</button>
        )}
      </nav>
    </header>
  )
}

export default Header
