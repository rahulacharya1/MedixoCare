import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Calendar, Clock, Check, AlertCircle } from 'lucide-react';

export default function DoctorAvailability() {
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState([]);
  const [timeChoices, setTimeChoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const fetchAvailability = async () => {
      try {
        const response = await axios.get('/api/doctors/doctor/availability/');
        setSchedule(response.data.schedule || []);
        setTimeChoices(response.data.time_choices || []);
      } catch (e) {
        console.error("Error fetching availability:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchAvailability();
  }, []);

  const handleToggle = (dayNum) => {
    setSchedule(prev => prev.map(item => {
      if (item.day_of_week === dayNum) {
        return { ...item, is_available: !item.is_available };
      }
      return item;
    }));
  };

  const handleTimeChange = (dayNum, field, value) => {
    setSchedule(prev => prev.map(item => {
      if (item.day_of_week === dayNum) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const response = await axios.post('/api/doctors/doctor/availability/', { schedule });
      if (response.data.success) {
        setMsg("Availability calendar updated successfully.");
      }
    } catch (err) {
      setMsg("Error saving availability. Please check values.");
    } finally {
      setSaving(false);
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
      <div className="max-w-3xl mx-auto px-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
          <div className="flex items-center space-x-3 border-b border-slate-250 border-slate-200 pb-4 mb-6">
            <Calendar className="h-6 w-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">Configure Consultations Schedule</h2>
              <p className="text-xs text-slate-500">Set active weekdays and standard clinic consulting hours</p>
            </div>
          </div>

          {msg && (
            <div className="bg-teal-50 border border-teal-200 text-teal-700 p-4 rounded-xl flex items-center space-x-2 text-sm mb-6">
              <Check className="h-4 w-4 shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              {schedule.map((day) => (
                <div key={day.day_of_week} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-2xl gap-4">
                  <div className="flex items-center space-x-3">
                    <input 
                      type="checkbox" 
                      checked={day.is_available}
                      onChange={() => handleToggle(day.day_of_week)}
                      className="h-4 w-4 rounded bg-white border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <span className="font-bold text-sm text-slate-700 w-24">{day.day_name}</span>
                  </div>

                  {day.is_available ? (
                    <div className="flex items-center space-x-2 text-xs">
                      <Clock className="h-4 w-4 text-slate-400" />
                      <select
                        value={day.start_time.substring(0, 5)}
                        onChange={(e) => handleTimeChange(day.day_of_week, 'start_time', e.target.value)}
                        className="bg-white border border-slate-250 border-slate-200 rounded-xl p-2 outline-none text-slate-700"
                      >
                        {timeChoices.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <span className="text-slate-400">to</span>
                      <select
                        value={day.end_time.substring(0, 5)}
                        onChange={(e) => handleTimeChange(day.day_of_week, 'end_time', e.target.value)}
                        className="bg-white border border-slate-250 border-slate-200 rounded-xl p-2 outline-none text-slate-700"
                      >
                        {timeChoices.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 flex items-center space-x-1">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Unavailable / Day Off</span>
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex space-x-3 pt-4 border-t border-slate-100">
              <button 
                type="submit" 
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold px-6 py-3 rounded-xl text-sm transition-all cursor-pointer shadow-lg shadow-blue-200"
              >
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
              <button 
                type="button"
                onClick={() => navigate('/doctor-dashboard')}
                className="bg-slate-100 hover:bg-slate-200 px-6 py-3 rounded-xl text-sm transition-all text-slate-755 font-bold text-slate-700"
              >
                Back to Dashboard
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
