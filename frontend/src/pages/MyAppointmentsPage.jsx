import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const API = import.meta.env.VITE_API_URL;

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!res.ok) throw new Error('Request failed');
        const data = await res.json();
        setAppointments(data.appointments);
      } catch {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancel = async (appointmentNo) => {
    setActionError('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    try {
      const res = await fetch(`${API}/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setAppointments((prev) => prev.map((a) => (a._id === target._id ? data.appointment : a)));
    } catch (err) {
      setActionError(err.message);
    }
  };

  const visible = appointments.filter(
    (a) => (status === 'All' || a.status === status) && (type === 'All' || a.visitType === type)
  );

  if (loading) return <div className="page"><p>Loading your appointments...</p></div>;
  if (error) return <div className="page"><p className="msg">{error}</p></div>;

  return (
    <div className="page">
      <h2>My Appointments</h2>
      <div className="filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {['All', 'in-person', 'video'].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      {actionError && <p className="msg">{actionError}</p>}
      {visible.length === 0 && <p>No appointments found.</p>}
      {visible.map((a) => (
        <AppointmentCard
          key={a._id}
          appointmentNo={a.appointmentNo}
          doctorName={a.doctorId?.name}
          date={a.date}
          timeSlot={a.timeSlot}
          visitType={a.visitType}
          status={a.status}
          fee={a.fee}
          onCancel={handleCancel}
        />
      ))}
    </div>
  );
}