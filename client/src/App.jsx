import { BrowserRouter, Route, Routes } from 'react-router-dom'
import CurrentUserProvider from './components/auth/CurrentUserProvider'
import RequireAuth from './components/auth/RequireAuth'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import BrowsePage from './pages/BrowsePage'
import IssuePage from './pages/IssuePage'
import NotFoundPage from './pages/NotFoundPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import VolumePage from './pages/VolumePage'
import ReadingListPage from './pages/ReadingListPage'

function App() {
  return (
    <BrowserRouter>
      <CurrentUserProvider>
        <Routes>
          <Route path="/" element={<RequireAuth><HomePage /></RequireAuth>} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/browse/volumes/:volumeId" element={<VolumePage />} />
          <Route path="/browse/issues/:issueId" element={<IssuePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/lists" element={<RequireAuth><ReadingListPage /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </CurrentUserProvider>
    </BrowserRouter>
  )
}

export default App
