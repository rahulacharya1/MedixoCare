import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Calendar, Clock, User, AlertTriangle, FileText, Upload, Trash2, CheckCircle2, XCircle, RefreshCw, FileUp
} from 'lucide-react';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  // File upload state
  const [uploadingId, setUploadingId] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [docType, setDocType] = useState('Lab Report');
  const [docName, setDocName] = useState('');

  // Reschedule state
  const [reschedulingId, setReschedulingId] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get('/api/appointments/mine/');
      if (response.data.results) {
        setAppointments(response.data.results);
      } else {
        setAppointments(response.data);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      setErrorMsg("Failed to load appointments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) return;
    try {
      await axios.post(`/api/appointments/${id}/cancel/`);
      fetchAppointments();
    } catch (err) {
      alert(err.response?.data?.detail || "Cancel failed.");
    }
  };

  const handleUploadSubmit = async (e, appointmentId) => {
    e.preventDefault();
    if (!selectedFile) {
      alert("Please select a file.");
      return;
    }
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('document_type', docType);
    formData.append('name', docName || selectedFile.name);

    try {
      await axios.post(`/api/appointments/${appointmentId}/upload-document/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSelectedFile(null);
      setDocName('');
      setUploadingId(null);
      fetchAppointments();
    } catch (err) {
      alert(err.response?.data?.detail || "Upload failed.");
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!window.confirm("Are you sure you want to delete this document?")) return;
    try {
      await axios.delete(`/api/appointments/document/${docId}/delete/`);
      fetchAppointments();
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
      await axios.put(`/api/appointments/${id}/edit/`, {
        date: newDate,
        time: newTime
      });
      setReschedulingId(null);
      setNewDate('');
      setNewTime('');
      fetchAppointments();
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
        
        {/* Profile Alert */}
        {user && !user.isProfileComplete && (
          <div className="bg-amber-55 bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between mb-8 text-amber-850">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
              <div>
                <p className="font-bold text-sm text-slate-900">Profile Details Incomplete</p>
                <p className="text-xs text-slate-600 mt-0.5">Please fill out your details (age, address, gender) in your profile page for faster bookings.</p>
              </div>
            </div>
            <Link to="/profile" className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0">
              Complete Profile
            </Link>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">Welcome back, {user?.username}</h1>
            <p className="text-sm text-slate-500 mt-1">Manage and track your active consultations and clinical records</p>
          </div>
          <Link to="/search" className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-2xl text-sm transition-all shadow-lg shadow-blue-200 text-center active:scale-95 cursor-pointer">
            Book New Appointment
          </Link>
        </div>

        {appointments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-500">
            <Calendar className="h-12 w-12 mx-auto text-slate-400 mb-4" />
            <p className="font-bold text-lg text-slate-800 mb-2">No Appointments Scheduled</p>
            <p className="text-sm mb-6 max-w-sm mx-auto text-slate-550">You do not have any past or active appointments booked at this hospital branch.</p>
            <Link to="/search" className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-2xl text-sm transition-all">
              Book Appointment Now
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {appointments.map((appt) => (
              <div key={appt.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                  
                  {/* Doctor & Date */}
                  <div className="space-y-4 flex-1">
                    <div className="flex items-start space-x-4">
                      {appt.doctor_detail?.image ? (
                        <img src={appt.doctor_detail.image} alt={appt.name} className="h-16 w-16 rounded-2xl object-cover border border-slate-200" />
                      ) : (
                        <div className="h-16 w-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-slate-200">
                          <User className="h-8 w-8" />
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold text-lg text-slate-900">Dr. {appt.doctor_detail?.name || 'Medical Doctor'}</h3>
                        <p className="text-xs text-blue-600 font-bold tracking-wide uppercase">{appt.doctor_detail?.specialist_detail?.name}</p>
                        <p className="text-xs text-slate-500 mt-1">{appt.hospital_detail?.name}</p>
                      </div>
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
                        <span className={`px-2.5 py-0.5 rounded-lg text-[10px] uppercase font-bold ${
                          appt.status === 'Confirmed' ? 'bg-teal-50 text-teal-700 border border-teal-200' :
                          appt.status === 'Cancelled' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                          appt.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>{appt.status}</span>
                      </div>
                    </div>

                    {appt.message && (
                      <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="font-bold text-slate-700 block mb-0.5">Note/Symptom:</span>
                        {appt.message}
                      </p>
                    )}
                  </div>

                  {/* Actions Column */}
                  <div className="flex flex-row lg:flex-col items-center gap-2 shrink-0">
                    <a 
                      href={`/api/appointments/${appt.id}/download-slip/`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="w-full lg:w-44 text-center bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-600 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300"
                    >
                      Download Slip (PDF)
                    </a>
                    
                    {appt.status !== 'Cancelled' && appt.status !== 'Completed' && (
                      <>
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
                          onClick={() => handleCancel(appt.id)}
                          className="w-full lg:w-44 bg-rose-50 border border-rose-200 hover:bg-rose-600 hover:text-white text-rose-600 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          Cancel Appointment
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Reschedule Drawer Form */}
                {reschedulingId === appt.id && (
                  <form onSubmit={(e) => handleRescheduleSubmit(e, appt.id)} className="mt-6 pt-6 border-t border-slate-100 max-w-md space-y-4">
                    <h4 className="font-bold text-sm text-blue-600 flex items-center space-x-1.5">
                      <RefreshCw className="h-4 w-4" />
                      <span>Reschedule Consultation Slot</span>
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">New Date</label>
                        <input 
                          type="date" 
                          required
                          min={new Date().toISOString().split('T')[0]}
                          value={newDate}
                          onChange={(e) => {
                            setNewDate(e.target.value);
                            loadSlots(appt.doctor, e.target.value, appt.id);
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">New Time Slot</label>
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
                        className="bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl text-xs font-bold text-slate-750"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* Documents list and upload */}
                <div className="mt-6 pt-6 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-bold text-sm text-slate-800 flex items-center space-x-1.5">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <span>Medical Records / Lab Reports</span>
                    </h4>
                    
                    {appt.status !== 'Cancelled' && (
                      <button 
                        onClick={() => setUploadingId(uploadingId === appt.id ? null : appt.id)}
                        className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 text-xs font-bold cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload File</span>
                      </button>
                    )}
                  </div>

                  {/* Upload Form */}
                  {uploadingId === appt.id && (
                    <form onSubmit={(e) => handleUploadSubmit(e, appt.id)} className="bg-slate-50 p-4 border border-slate-200 rounded-2xl mb-4 max-w-md space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                        <span className="text-xs font-bold text-blue-600 flex items-center space-x-1">
                          <FileUp className="h-3.5 w-3.5" />
                          <span>Attach Lab Report or Image</span>
                        </span>
                        <button type="button" onClick={() => setUploadingId(null)} className="text-slate-500 hover:text-slate-900 text-xs">&times; Close</button>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Document Category</label>
                          <select
                            value={docType}
                            onChange={(e) => setDocType(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs outline-none text-slate-700"
                          >
                            <option value="Lab Report">Lab Report</option>
                            <option value="Prescription">Prescription</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Custom File Title</label>
                          <input 
                            type="text" 
                            placeholder="e.g. Blood Test"
                            value={docName}
                            onChange={(e) => setDocName(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs outline-none text-slate-700"
                          />
                        </div>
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
                        Upload Document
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
                            <div className="overflow-hidden">
                              <a 
                                href={doc.file_url || doc.file} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="font-bold text-slate-700 hover:text-blue-600 transition-colors truncate block"
                              >
                                {doc.name}
                              </a>
                              <span className="text-[10px] text-slate-400 uppercase">{doc.document_type}</span>
                            </div>
                          </div>

                          {(doc.uploaded_by === user?.userId || user?.role === 'superuser') && (
                            <button 
                              onClick={() => handleDeleteDocument(doc.id)} 
                              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg transition-all shrink-0 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-450 text-slate-400">No medical reports attached to this consultation.</p>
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
