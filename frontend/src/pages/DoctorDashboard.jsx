import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Calendar, Clock, User, FileText, Upload, Trash2, CheckCircle2, XCircle, Sliders, FileUp
} from 'lucide-react';

export default function DoctorDashboard() {
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Prescription upload state
  const [uploadingId, setUploadingId] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [docName, setDocName] = useState('');

  // Reschedule state
  const [reschedulingId, setReschedulingId] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/api/doctors/doctor/dashboard/');
      if (response.data.results) {
        setDoctor(response.data.results.doctor);
        setAppointments(response.data.results.appointments);
      } else {
        setDoctor(response.data.doctor);
        setAppointments(response.data.appointments);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleStatusUpdate = async (appointmentId, statusValue) => {
    if (!window.confirm(`Are you sure you want to mark this appointment as ${statusValue}?`)) return;
    try {
      await axios.post(`/api/doctors/doctor/appointments/${appointmentId}/status/${statusValue}/`);
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Status update failed.");
    }
  };

  const handlePrescriptionSubmit = async (e, appointmentId) => {
    e.preventDefault();
    if (!selectedFile) {
      alert("Please select a file.");
      return;
    }
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('document_type', 'Prescription');
    formData.append('name', docName || 'Digital Prescription');

    try {
      await axios.post(`/api/appointments/${appointmentId}/upload-document/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSelectedFile(null);
      setDocName('');
      setUploadingId(null);
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Prescription upload failed.");
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!window.confirm("Are you sure you want to delete this prescription/document?")) return;
    try {
      await axios.delete(`/api/appointments/document/${docId}/delete/`);
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Delete failed.");
    }
  };

  const loadSlots = async (doctorId, dateStr, appointmentId) => {
    if (!doctorId || !dateStr) return;
    try {
      const response = await axios.get(`/api/appointments/booked-slots/?doctor_id=${doctorId}&date=${dateStr}&appointment_id=${appointmentId}`);
      setAvailableSlots(response.data.available_slots || []);
      setBookedSlots(response.data.booked_slots || []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRescheduleSubmit = async (e, id) => {
    e.preventDefault();
    if (!newDate || !newTime) return;
    try {
      await axios.post(`/api/doctors/doctor/appointments/${id}/reschedule/`, {
        date: newDate,
        time: newTime
      });
      setReschedulingId(null);
      setNewDate('');
      setNewTime('');
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Reschedule failed.");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-50 text-slate-800 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Doctor Header Profile */}
        {doctor && (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm mb-8">
            <div className="flex items-center space-x-4">
              {doctor.image ? (
                <img src={doctor.image} alt={doctor.name} className="h-20 w-20 rounded-2xl object-cover border border-slate-200" />
              ) : (
                <div className="h-20 w-20 rounded-2xl bg-blue-50 text-blue-650 flex items-center justify-center border border-slate-200">
                  <User className="h-10 w-10" />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-black text-slate-900 flex items-center space-x-2">
                  <span>Dr. {doctor.name}</span>
                </h1>
                <p className="text-sm text-blue-600 font-bold tracking-wide uppercase">{doctor.specialist_detail?.name} Specialty</p>
                <p className="text-xs text-slate-500 mt-1">{doctor.hospital_detail?.name}</p>
              </div>
            </div>

            <Link to="/doctor-availability" className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-2xl text-sm transition-all flex items-center space-x-2 cursor-pointer shadow-lg shadow-blue-200">
              <Sliders className="h-4 w-4" />
              <span>Configure Availability Calendar</span>
            </Link>
          </div>
        )}

        <h2 className="text-xl font-bold mb-6 text-slate-800 flex items-center space-x-2">
          <Calendar className="text-blue-600 h-5 w-5" />
          <span>Consultation Appointments Checklist</span>
        </h2>

        {appointments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-500 shadow-sm">
            <Calendar className="h-10 w-10 mx-auto text-slate-400 mb-3" />
            <p className="font-bold text-slate-800 mb-1">No Active Patients</p>
            <p className="text-xs text-slate-500">There are no pending or confirmed consultations booked in your queue today.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {appointments.map((appt) => (
              <div key={appt.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                  
                  {/* Patient Info */}
                  <div className="flex-1 space-y-4">
                    <div>
                      <h3 className="font-bold text-lg text-slate-900">Patient: {appt.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Email: {appt.email} | Phone: {appt.phone}</p>
                    </div>

                    <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
                      <div className="flex items-center space-x-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                        <Calendar className="h-4 w-4 text-blue-600" />
                        <span>{appt.date}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                        <Clock className="h-4 w-4 text-blue-600" />
                        <span>{appt.time.substring(0, 5)}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                        <span className="text-slate-500">Status:</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                          appt.status === 'Confirmed' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                          appt.status === 'Cancelled' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                          appt.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          'bg-amber-50 text-amber-700 border border-amber-250'
                        }`}>{appt.status}</span>
                      </div>
                    </div>

                    {appt.message && (
                      <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="font-bold text-slate-700 block mb-0.5">Symptoms / Notes:</span>
                        {appt.message}
                      </p>
                    )}
                  </div>

                  {/* Actions Column */}
                  <div className="flex flex-row lg:flex-col items-center gap-2 shrink-0">
                    {appt.status !== 'Completed' && appt.status !== 'Cancelled' && (
                      <>
                        <button 
                          onClick={() => handleStatusUpdate(appt.id, 'Confirmed')}
                          className="w-full lg:w-44 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer shadow-md shadow-blue-100"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Confirm</span>
                        </button>
                        <button 
                          onClick={() => handleStatusUpdate(appt.id, 'Completed')}
                          className="w-full lg:w-44 bg-emerald-50 border border-emerald-250 hover:bg-emerald-600 text-emerald-600 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <span>Complete Case</span>
                        </button>
                        <button 
                          onClick={() => {
                            setReschedulingId(appt.id === reschedulingId ? null : appt.id);
                            setNewDate('');
                            setNewTime('');
                          }}
                          className="w-full lg:w-44 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          Reschedule
                        </button>
                        <button 
                          onClick={() => handleStatusUpdate(appt.id, 'Cancelled')}
                          className="w-full lg:w-44 bg-rose-50 border border-rose-200 hover:bg-rose-600 text-rose-600 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Cancel Booking</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Reschedule Drawer Form */}
                {reschedulingId === appt.id && (
                  <form onSubmit={(e) => handleRescheduleSubmit(e, appt.id)} className="mt-6 pt-6 border-t border-slate-100 max-w-md space-y-4">
                    <h4 className="font-bold text-sm text-blue-600">Reschedule Consultation Slot</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-550 uppercase tracking-wider mb-2">New Date</label>
                        <input 
                          type="date" 
                          required
                          min={new Date().toISOString().split('T')[0]}
                          value={newDate}
                          onChange={(e) => {
                            setNewDate(e.target.value);
                            loadSlots(doctor.id, e.target.value, appt.id);
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-550 uppercase tracking-wider mb-2">New Time Slot</label>
                        <select
                          required
                          value={newTime}
                          onChange={(e) => setNewTime(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-700"
                        >
                          <option value="">Select slot</option>
                          {availableSlots.map(slot => (
                            <option key={slot} value={slot} disabled={bookedSlots.includes(slot)}>
                              {slot} {bookedSlots.includes(slot) ? '(Booked)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer shadow-md shadow-blue-200">
                        Confirm Reschedule
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setReschedulingId(null)}
                        className="bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl text-xs font-bold text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* Upload Prescription Section */}
                <div className="mt-6 pt-6 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-bold text-sm text-slate-800 flex items-center space-x-1.5">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <span>Lab Reports & Attached Prescriptions</span>
                    </h4>
                    
                    {appt.status !== 'Cancelled' && (
                      <button 
                        onClick={() => setUploadingId(uploadingId === appt.id ? null : appt.id)}
                        className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 text-xs font-bold cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload Digital Prescription</span>
                      </button>
                    )}
                  </div>

                  {/* Upload Prescription Form */}
                  {uploadingId === appt.id && (
                    <form onSubmit={(e) => handlePrescriptionSubmit(e, appt.id)} className="bg-slate-50 p-4 border border-slate-200 rounded-2xl mb-4 max-w-md space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                        <span className="text-xs font-bold text-blue-600 flex items-center space-x-1">
                          <FileUp className="h-3.5 w-3.5" />
                          <span>Attach Prescription File</span>
                        </span>
                        <button type="button" onClick={() => setUploadingId(null)} className="text-slate-500 hover:text-slate-900 text-xs">&times; Close</button>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Prescription Label</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Dosage instructions, digital slip"
                          value={docName}
                          onChange={(e) => setDocName(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs outline-none text-slate-700"
                        />
                      </div>
                      <div>
                        <input 
                          type="file" 
                          required
                          onChange={(e) => setSelectedFile(e.target.files[0])}
                          className="text-xs text-slate-500 block w-full file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100 cursor-pointer"
                        />
                      </div>
                      <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer shadow-md shadow-blue-200">
                        Submit Prescription
                      </button>
                    </form>
                  )}

                  {appt.documents && appt.documents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {appt.documents.map((doc) => (
                        <div key={doc.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between text-xs">
                          <div className="flex items-center space-x-2.5 overflow-hidden">
                            <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-slate-200">
                              <FileText className="h-4 w-4" />
                            </div>
                            <div className="overflow-hidden font-medium">
                              <a 
                                href={doc.file_url || doc.file} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="font-bold text-slate-700 hover:text-blue-600 transition-all truncate block"
                              >
                                {doc.name}
                              </a>
                              <span className="text-[10px] text-slate-400 uppercase">{doc.document_type}</span>
                            </div>
                          </div>

                          <button 
                            onClick={() => handleDeleteDocument(doc.id)} 
                            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg transition-all shrink-0 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No medical documents uploaded.</p>
                  )}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
