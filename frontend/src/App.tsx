import { BrowserRouter, Routes, Route, Navigate, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { ConfigProvider, theme } from 'antd';
import PlanCreate from './pages/PlanCreate';
import PlanStudy from './pages/PlanStudy';
import History from './pages/History';
import Login from './pages/Login';
import './App.css';

function NavRight() {
  const navigate = useNavigate();
  const username = localStorage.getItem('username');
  const token = localStorage.getItem('token');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login');
  };

  return (
    <div className="nav-right" style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
      <span className="logo-sub" style={{ textTransform: 'uppercase' }}>MVP VERSION 1.0</span>
      {token && (
        <>
          <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', opacity: 0.8 }}>USER: {username}</span>
          <button
            onClick={handleLogout}
            style={{
              background: 'transparent',
              border: '1px solid currentColor',
              color: 'currentColor',
              padding: '4px 8px',
              fontFamily: 'var(--font-primary)',
              fontSize: '0.8rem',
              cursor: 'pointer',
              textTransform: 'uppercase'
            }}
          >
            LOGOUT
          </button>
        </>
      )}
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token');
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#E22B2B',
          borderRadius: 0,
          fontFamily: "var(--font-primary)",
        },
      }}
    >
      <BrowserRouter>
        <div className="page-border"></div>
        <nav className="nav-bar">
          <div className="nav-left">
            <span className="logo">STUDY. VIDEO</span>
            <span className="logo-sub">ENGLISH LEARNING SYSTEM</span>
          </div>
          <div className="nav-center">
            <NavLink to="/plan/create" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>My Plan</NavLink>
            <NavLink to="/plan/study/active" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>Study Room</NavLink>
            <NavLink to="/history" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>History</NavLink>
          </div>
          <NavRight />
        </nav>

        <main>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/plan/create" element={<RequireAuth><PlanCreate /></RequireAuth>} />
            <Route path="/plan/study/:id" element={<RequireAuth><PlanStudy /></RequireAuth>} />
            <Route path="/plan/study/active" element={<RequireAuth><PlanStudy /></RequireAuth>} />
            <Route path="/history" element={<RequireAuth><History /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/plan/create" replace />} />
          </Routes>
        </main>
      </BrowserRouter>
    </ConfigProvider>
  );
}
