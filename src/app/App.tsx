import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { Activity } from './pages/Activity.js';
import { Home } from './pages/Home.js';
import { How } from './pages/How.js';
import { Preferences, prefsHref } from './pages/Preferences.js';
import { Privacy } from './pages/Privacy.js';
import { Settings } from './pages/Settings.js';
import { Setup } from './pages/Setup.js';
import { ACCOUNTS_ON, AccountSync } from './sync.js';

/** The page used to be "Tune" at /a/:id/tune; keep old links and bookmarks working. */
function OldTuneLink() {
  const { id = '' } = useParams();
  return <Navigate to={prefsHref(id)} replace />;
}

// Each page renders its own frame: Home puts the top bar inside its photo hero,
// everything else uses <Page> (top bar, content, legal footer).
export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      {ACCOUNTS_ON && <AccountSync />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/start" element={<Setup mode="start" />} />
        <Route path="/add" element={<Setup mode="add" />} />
        <Route path="/a/:id" element={<Activity />} />
        <Route path="/a/:id/preferences" element={<Preferences />} />
        <Route path="/a/:id/tune" element={<OldTuneLink />} />
        <Route path="/how" element={<How />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
