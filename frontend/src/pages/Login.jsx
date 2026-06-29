import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { KeyRound, Mail, AlertTriangle, ArrowRight } from 'lucide-react';

export default function Login() {
  const { loginUser, user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [otpFlow, setOtpFlow] = useState(searchParams.get('action') === 'otp');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user) {
      if (user.role === 'patient') navigate('/dashboard');
      else if (user.role === 'doctor') navigate('/doctor-dashboard');
      else navigate('/admin-dashboard');
    }
  }, [user]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const response = await axios.post('/api/users/login/', {
        username,
        password
      });
      if (response.data.success) {
        loginUser(response.data.token, {
          userId: response.data.user_id,
          username: response.data.username,
          role: response.data.role,
          isProfileComplete: response.data.is_profile_complete
        });
        
        const next = searchParams.get('next');
        if (next) {
          navigate(next);
        } else if (response.data.role === 'doctor') {
          navigate('/doctor-dashboard');
        } else if (response.data.role === 'admin' || response.data.role === 'superuser') {
          navigate('/admin-dashboard');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.non_field_errors?.[0] || 'Invalid credentials or connection error.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const response = await axios.post('/api/users/register/', { email });
      if (response.data.success) {
        navigate('/verify-otp', { state: { email, next: searchParams.get('next') } });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.email?.[0] || err.response?.data?.non_field_errors?.[0] || 'Error generating OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-800 py-16 px-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-xl">
        <h2 className="text-3xl font-extrabold text-center tracking-tight text-slate-900 mb-2">
          {otpFlow ? 'Patient Access' : 'Staff Gateway'}
        </h2>
        <p className="text-sm text-slate-500 text-center mb-6">
          {otpFlow 
            ? 'Sign in or create account securely using email OTP verification'
            : 'Enter credentials to access clinical dashboard panels'
          }
        </p>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-250 border-rose-200 text-rose-700 p-3 rounded-xl flex items-center space-x-2 text-sm mb-4">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        {otpFlow ? (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input 
                  type="email" 
                  required
                  placeholder="e.g. yourname@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 transition-all text-slate-800"
                />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-blue-100"
            >
              <span>{loading ? 'Generating OTP...' : 'Send Login OTP'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Username</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input 
                  type="text" 
                  required
                  placeholder="Clinical username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 transition-all text-slate-800"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Password</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input 
                  type="password" 
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 transition-all text-slate-800"
                />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-blue-100"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In with Password'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
          <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-450 text-slate-500">Or Switch Portal</span></div>
        </div>

        <button 
          onClick={() => { setOtpFlow(!otpFlow); setErrorMsg(''); }}
          className="w-full bg-slate-50 border border-slate-200 hover:bg-slate-100 py-3 rounded-xl text-sm font-bold transition-all text-blue-600 cursor-pointer"
        >
          {otpFlow ? 'Use Username & Password' : 'Use Patient OTP Verification'}
        </button>
      </div>
    </div>
  );
}
