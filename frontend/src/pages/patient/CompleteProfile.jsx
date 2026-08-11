import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShieldAlert, AlertTriangle } from 'lucide-react';

export default function CompleteProfile() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const response = await axios.post('/api/users/complete-profile/', {
        phone,
        age: parseInt(age),
        gender,
        address
      });
      if (response.data.success) {
        navigate('/dashboard');
      }
    } catch (err) {
      const data = err.response?.data;
      const errorText = data?.phone?.[0] || data?.age?.[0] || data?.gender?.[0] || data?.address?.[0] || data?.non_field_errors?.[0] || 'Validation error. Please verify input fields.';
      setErrorMsg(errorText);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-800 py-16 px-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-xl">
        <div className="mx-auto h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 mb-4 animate-pulse">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">Complete Profile</h2>
        <p className="text-sm text-slate-500 text-center mb-6">
          Please provide some additional details to unlock full booking capabilities on your health dashboard.
        </p>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-center space-x-2 text-sm mb-4">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Phone Number</label>
            <input 
              type="text" 
              required
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm outline-none focus:border-blue-500 transition-all text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Age</label>
            <input 
              type="number" 
              required
              min="1"
              max="125"
              placeholder="e.g. 28"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm outline-none focus:border-blue-500 transition-all text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Gender</label>
            <select
              required
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm outline-none focus:border-blue-500 transition-all text-slate-800"
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Address</label>
            <textarea
              required
              placeholder="Your complete residential address..."
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows="3"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm outline-none focus:border-blue-500 transition-all text-slate-800 resize-none"
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center cursor-pointer shadow-lg shadow-blue-200"
          >
            <span>{loading ? 'Submitting Details...' : 'Save & Continue'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
