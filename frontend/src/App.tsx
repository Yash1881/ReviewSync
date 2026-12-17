import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import { clearToken, finishLogin, getToken, startLogin } from './lib/api'
import type { User } from './lib/types'
import HistoryPage from './pages/HistoryPage'
import LandingPage from './pages/LandingPage'
import ReviewPage from './pages/ReviewPage'

finishLogin()

function App() {
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    const token = getToken()
    if (!token) return
    fetch('https://api.github.com/user', { headers: { Authorization: `Bearer ${token}` } })
      .then(async res => {
        // An expired token would also make public pull requests fail to load
        if (res.status === 401) return clearToken()
        const data = await res.json()
        if (data.login) setUser({ login: data.login, avatar_url: data.avatar_url })
      })
      .catch(() => { /* Offline: carry on as a guest */ })
  }, [])

  return (
    <BrowserRouter>
      <div className="app">
        <Header user={user} onLogin={startLogin} onLogout={() => { clearToken(); setUser(null) }} />
        <main>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/review/:prUrlEncoded" element={<ReviewPage user={user} />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="*" element={
              <div className="notice">
                <h1>Page not found</h1>
                <div className="actions"><Link className="btn primary" to="/">Go to the start</Link></div>
              </div>
            } />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
