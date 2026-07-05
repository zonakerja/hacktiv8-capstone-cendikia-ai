import { ReactNode, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { api } from './api';
import { authClient, SKIP_KEY_FLAG } from './auth';
import LoginPage from './pages/LoginPage';
import SetupKeyPage from './pages/SetupKeyPage';
import ChatPage from './pages/ChatPage';
import NotebookPage from './pages/NotebookPage';
import ProfilePage from './pages/ProfilePage';
import LearningPage from './pages/learning/LearningPage';

function Splash() {
  return (
    <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-950 via-sky-950 to-blue-950">
      <div className="flex animate-pulse flex-col items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-cyan-400">
          <GraduationCap className="h-7 w-7 text-white" />
        </div>
        <p className="text-sm font-semibold text-slate-400">Memuat...</p>
      </div>
    </div>
  );
}

/**
 * Gate API key: setelah login, bila user belum punya Gemini API key
 * dan belum memilih "lewati", arahkan ke halaman pengisian key.
 */
function KeyGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'need' | 'ok'>('loading');

  useEffect(() => {
    if (localStorage.getItem(SKIP_KEY_FLAG)) {
      setState('ok');
      return;
    }
    api
      .getApiKeyStatus()
      .then((status) => setState(status.hasKey ? 'ok' : 'need'))
      .catch(() => setState('ok'));
  }, []);

  if (state === 'loading') return <Splash />;
  if (state === 'need') return <Navigate to="/setup-key" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <Splash />;

  if (!session) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/setup-key" element={<SetupKeyPage />} />
      <Route
        path="/"
        element={
          <KeyGate>
            <ChatPage />
          </KeyGate>
        }
      />
      <Route path="/profile" element={<ProfilePage />} />
      <Route
        path="/notebook"
        element={
          <KeyGate>
            <NotebookPage />
          </KeyGate>
        }
      />
      <Route
        path="/learning"
        element={
          <KeyGate>
            <LearningPage />
          </KeyGate>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
