import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import Home from './pages/Home';
import Places from './pages/Places';
import AdminPlaces from './pages/AdminPlaces';
import PlaceDetail from './pages/PlaceDetail';
import AdminDashboard from './pages/AdminDashboard';
import AdminSubmissions from './pages/AdminSubmissions';
import VibeQuiz from './pages/VibeQuiz';
import SuggestPlace from './pages/SuggestPlace';
import MySubmissions from './pages/MySubmissions';
import MyReviews from './pages/MyReviews';
import SavedCafes from './pages/SavedCafes';
import AdminReviews from './pages/AdminReviews';
import AdminCrowdReports from './pages/AdminCrowdReports';
import UserProfile from './pages/UserProfile';
import AdminUsers from './pages/AdminUsers';

const getUser = () => JSON.parse(localStorage.getItem('user'));

// Must be logged in
function RequireLogin({ children }) {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" replace />;
}

// Must be an admin
function RequireAdmin({ children }) {
  const token = localStorage.getItem('token');
  return token && getUser()?.role === 'admin' ? children : <Navigate to="/login" replace />;
}

// User-side pages: admins are sent to their own dashboard
function UserSide({ children }) {
  return getUser()?.role === 'admin' ? <Navigate to="/admin" replace /> : children;
}

// Login and Register: logged-in people go to their own home
function GuestOnly({ children }) {
  const token = localStorage.getItem('token');
  if (!token) return children;
  return <Navigate to={getUser()?.role === 'admin' ? '/admin' : '/'} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Auth */}
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />

        {/* User side */}
        <Route path="/" element={<RequireLogin><UserSide><Home /></UserSide></RequireLogin>} />
        <Route path="/places" element={<UserSide><Places /></UserSide>} />
        <Route path="/quiz" element={<UserSide><VibeQuiz /></UserSide>} />
        <Route path="/suggest" element={<RequireLogin><UserSide><SuggestPlace /></UserSide></RequireLogin>} />
        <Route path="/my-submissions" element={<RequireLogin><UserSide><MySubmissions /></UserSide></RequireLogin>} />
        <Route path="/my-reviews" element={<RequireLogin><UserSide><MyReviews /></UserSide></RequireLogin>} />
        <Route path="/saved" element={<RequireLogin><UserSide><SavedCafes /></UserSide></RequireLogin>} />

        {/* Shared: admins use this to moderate reviews */}
        <Route path="/places/:id" element={<PlaceDetail />} />
        <Route path="/users/:id" element={<UserProfile />} />

        {/* Admin side */}
        <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
        <Route path="/admin/places" element={<RequireAdmin><AdminPlaces /></RequireAdmin>} />
        <Route path="/admin/submissions" element={<RequireAdmin><AdminSubmissions /></RequireAdmin>} />
        <Route path="/admin/reviews" element={<RequireAdmin><AdminReviews /></RequireAdmin>} />
        <Route path="/admin/crowd-reports" element={<RequireAdmin><AdminCrowdReports /></RequireAdmin>} />
        <Route path="/admin/users" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;