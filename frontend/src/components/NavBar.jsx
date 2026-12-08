import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="nav">
      <span className="brand">MediSlot</span>
      {!token && <Link to="/">Login</Link>}
      {token && <Link to="/book">Book</Link>}
      {token && <Link to="/my-appointments">My Appointments</Link>}
      {token && role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
      {token && (
        <span className="nav-right">
          {user?.name} ({role})
          <button onClick={handleLogout}>Logout</button>
        </span>
      )}
    </nav>
  );
}