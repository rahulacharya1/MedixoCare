import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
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
        otp,
        email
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
      setErrorMsg(err.response?.data?.otp?.[0] || err.response?.data?.non_field_errors?.[0] || 'Invalid OTP code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-800 py-16 px-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-xl">
        <div className="mx-auto h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 mb-4 animate-bounce">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-bold text-center mb-2 text-slate-900">Enter OTP Code</h2>
        <p className="text-sm text-slate-500 text-center mb-6">
          We have sent a verification code to <span className="font-bold text-blue-600">{email}</span>. Please enter it below.
        </p>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-center space-x-2 text-sm mb-4">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">6-Digit Code</label>
            <input 
              type="text" 
              maxLength="6"
              required
              placeholder="e.g. 123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3.5 text-center tracking-widest text-lg font-bold outline-none focus:border-blue-500 transition-all text-slate-800"
            />
          </div>
          <button 
            type="submit" 
            disabled={loading || otp.length !== 6}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center cursor-pointer shadow-lg shadow-blue-200"
          >
            <span>{loading ? 'Verifying OTP...' : 'Verify Code'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
