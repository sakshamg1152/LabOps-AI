import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login key="login" />} />
          {/* Temporary handler for /register until Phase 1.3 (Registration Page) is implemented */}
          <Route
            path="/register"
            element={
              <Login
                key="register-pending"
                initialNotice="Account registration (/register) is scheduled for Phase 1.3 and is not yet active."
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
