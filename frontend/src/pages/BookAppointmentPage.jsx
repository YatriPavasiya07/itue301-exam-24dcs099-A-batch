import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL;
const SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`${API}/doctors`)
      .then((res) => res.json())
      .then((data) => setDoctors(data.doctors || []))
      .catch(() => setResult({ ok: false, text: 'Could not load doctors' }))
      .finally(() => setLoading(false));
  }, []);

  // derived during render, NOT stored in state
  const selected = doctors.find((d) => d._id === doctorId);
  const fee = selected
    ? visitType === 'video'
      ? Math.round(selected.consultationFee * 0.8)
      : selected.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResult(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setResult({ ok: true, text: `Booked! Appointment No: ${data.appointment.appointmentNo}` });
    } catch (err) {
      setResult({ ok: false, text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="page"><p>Loading doctors...</p></div>;

  return (
    <div className="page">
      <h2>Book Appointment</h2>
      <form onSubmit={handleSubmit} className="form">
        <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
          <option value="">Select doctor</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id} disabled={!d.isAvailable}>
              {d.name} - {d.specialization} (₹{d.consultationFee}){!d.isAvailable ? ' - unavailable' : ''}
            </option>
          ))}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
          {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={visitType} onChange={(e) => setVisitType(e.target.value)}>
          <option value="in-person">in-person</option>
          <option value="video">video</option>
        </select>
        <p className="fee">Payable fee: ₹{fee}</p>
        <button type="submit" disabled={submitting}>{submitting ? 'Booking...' : 'Book'}</button>
      </form>
      {result && <p className="msg" style={{ color: result.ok ? '#16a34a' : '#b91c1c' }}>{result.text}</p>}
    </div>
  );
}