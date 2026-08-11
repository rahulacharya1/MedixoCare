import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, AlertTriangle } from 'lucide-react';

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const { loginUser } = useAuth();

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (location.state && location.state.email) {
      setEmail(location.state.email);
    } else {
      navigate('/login?action=otp');
    }
  }, [location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const response = await axios.post('/api/users/verify-otp/', {
        email,
        otp
      });

      if (response.data.success) {
        loginUser(response.data.token, {
          userId: response.data.user_id,
          username: response.data.username,
          role: response.data.role,
          isProfileComplete: response.data.is_profile_complete
        });

        const next = location.state?.next;
        if (next) {
          navigate(next);
        } else if (!response.data.is_profile_complete) {
          navigate('/complete-profile');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.non_field_errors?.[0] || 'Invalid OTP code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-800 py-16 px-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-xl">
        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-extrabold text-center tracking-tight text-slate-900 mb-2">
          Verify OTP Security Code
        </h2>
        <p className="text-xs text-slate-500 text-center mb-6">
          We sent a 6-digit passcode to <span className="font-bold text-slate-700">{email}</span>
        </p>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-center space-x-2 text-sm mb-4">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
            <span className="font-semibold text-xs">{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Enter 6-Digit OTP</label>
            <input 
              type="text" 
              required
              maxLength={6}
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-center font-mono text-xl tracking-[0.5em] outline-none focus:border-blue-500 transition-all text-slate-800"
            />
          </div>
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-blue-100"
          >
            <span>{loading ? 'Verifying...' : 'Verify & Continue'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
