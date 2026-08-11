import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import SubdomainSwitcher from '../../components/SubdomainSwitcher';
import { 
  Building2, 
  Stethoscope, 
  UserCheck, 
  HeartPulse, 
  Pill, 
  Receipt, 
  ShieldCheck,
  KeyRound, 
  Mail, 
  AlertTriangle, 
  ArrowRight,
  Sparkles,
  Lock
} from 'lucide-react';

const ROLES = [
  { id: 'HOSPITAL_ADMIN', label: 'Hospital Admin', icon: Building2, color: 'from-blue-600 to-indigo-600', route: '/dashboard/admin' },
  { id: 'DOCTOR', label: 'Doctor', icon: Stethoscope, color: 'from-indigo-600 to-purple-600', route: '/dashboard/doctor' },
  { id: 'PATIENT', label: 'Patient', icon: UserCheck, color: 'from-emerald-600 to-teal-600', route: '/dashboard/patient' },
  { id: 'NURSE', label: 'Nurse / Staff', icon: HeartPulse, color: 'from-rose-600 to-pink-600', route: '/dashboard/nurse' },
  { id: 'PHARMACIST', label: 'Pharmacist', icon: Pill, color: 'from-amber-500 to-orange-600', route: '/dashboard/pharmacy' },
  { id: 'ACCOUNTANT', label: 'Accountant', icon: Receipt, color: 'from-cyan-600 to-blue-600', route: '/dashboard/billing' },
];

const DEMO_PILLS = [
  { label: 'Hospital Admin', role: 'HOSPITAL_ADMIN', username: 'admin', password: 'admin123', icon: Building2, bg: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' },
  { label: 'Doctor', role: 'DOCTOR', username: 'dr_smith', password: 'doctor123', icon: Stethoscope, bg: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100' },
  { label: 'Patient', role: 'PATIENT', username: 'patient_john', password: 'patient123', icon: UserCheck, bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' },
  { label: 'Nurse', role: 'NURSE', username: 'nurse_sarah', password: 'nurse123', icon: HeartPulse, bg: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100' },
  { label: 'Pharmacist', role: 'PHARMACIST', username: 'pharma_mike', password: 'pharma123', icon: Pill, bg: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' },
  { label: 'Accountant', role: 'ACCOUNTANT', username: 'billing_alex', password: 'billing123', icon: Receipt, bg: 'bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100' },
  { label: 'Super Admin', role: 'HOSPITAL_ADMIN', username: 'superuser', password: 'admin123', icon: ShieldCheck, bg: 'bg-slate-900 text-slate-100 border-slate-700 hover:bg-slate-800' },
];

export default function Login() {
  const { loginUser, user } = useAuth();
  const { tenant, subdomain } = useTenant();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('HOSPITAL_ADMIN');
  const [otpFlow, setOtpFlow] = useState(searchParams.get('action') === 'otp');
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Handle immediate redirection if user is already logged in
  useEffect(() => {
    if (user) {
      redirectUserByRole(user.role);
    }
  }, [user]);

  const redirectUserByRole = (role) => {
    const next = searchParams.get('next');
    if (next) {
      navigate(next);
      return;
    }

    const r = (role || '').toUpperCase();
    if (r === 'DOCTOR') navigate('/dashboard/doctor');
    else if (r === 'PATIENT') navigate('/dashboard/patient');
    else if (r === 'NURSE') navigate('/dashboard/nurse');
    else if (r === 'PHARMACIST') navigate('/dashboard/pharmacy');
    else if (r === 'ACCOUNTANT') navigate('/dashboard/billing');
    else navigate('/dashboard/admin');
  };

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
        const returnedRole = response.data.role;
        loginUser(response.data.token, {
          userId: response.data.user_id,
          username: response.data.username,
          email: response.data.email,
          role: returnedRole,
          hospital: response.data.hospital,
          isProfileComplete: response.data.is_profile_complete
        });
        redirectUserByRole(returnedRole);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.non_field_errors?.[0] || 'Invalid username or password.');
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
      setErrorMsg(err.response?.data?.email?.[0] || err.response?.data?.non_field_errors?.[0] || 'Error sending login OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (pill) => {
    setActiveTab(pill.role);
    setUsername(pill.username);
    setPassword(pill.password);
    setErrorMsg('');
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center bg-slate-50 text-slate-800 py-12 px-4 selection:bg-blue-600/10">
      
      {/* Subdomain / Tenant Top Header Banner */}
      <div className="w-full max-w-xl mb-6 flex items-center justify-between bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-lg shadow-md">
            {tenant?.name ? tenant.name.charAt(0) : 'M'}
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-slate-900">
              {tenant?.name || 'Apollo Super Speciality Hospital'}
            </h1>
            <p className="text-xs text-slate-500 font-mono flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block"></span>
              {subdomain || 'apollo'}.medixocare.in
            </p>
          </div>
        </div>

        {/* Subdomain Switcher */}
        <SubdomainSwitcher />
      </div>

      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        
        {/* Title */}
        <div className="text-center mb-6">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Universal Portal Sign In
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Access your hospital dashboard workspace with role-based credentials
          </p>
        </div>

        {/* Interactive Role Tabs */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1.5 bg-slate-100/80 rounded-2xl mb-6">
          {ROLES.map((r) => {
            const Icon = r.icon;
            const isActive = activeTab === r.id;
            return (
              <button
                key={r.id}
                onClick={() => { setActiveTab(r.id); setErrorMsg(''); }}
                className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                  isActive
                    ? `bg-gradient-to-r ${r.color} text-white shadow-md scale-102`
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 mb-1" />
                <span className="truncate w-full text-center">{r.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Fill Demo Pills */}
        <div className="mb-6 bg-slate-50 border border-slate-200/80 p-3.5 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Click Quick-Fill Pills to Test Any Role:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_PILLS.map((pill, idx) => {
              const Icon = pill.icon;
              return (
                <button
                  key={idx}
                  onClick={() => handleQuickFill(pill)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-transform hover:scale-105 cursor-pointer ${pill.bg}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3.5 rounded-xl flex items-center space-x-2 text-xs font-bold mb-4">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {otpFlow ? (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Patient Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="patient@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-medium outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-800"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-blue-200"
            >
              <span>{loading ? 'Sending OTP...' : 'Send Login OTP'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Username / Identifier ({ROLES.find(r => r.id === activeTab)?.label})
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="e.g. admin, dr_smith, nurse_sarah"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-medium outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-medium outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-800"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-blue-200 hover:scale-[1.01]"
            >
              <span>{loading ? 'Authenticating...' : `Sign In as ${ROLES.find(r => r.id === activeTab)?.label}`}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
          <div className="relative flex justify-center text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">
            <span className="bg-white px-3">Options</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-center text-xs">
          <button
            onClick={() => { setOtpFlow(!otpFlow); setErrorMsg(''); }}
            className="w-full bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2.5 rounded-xl font-bold transition-all text-blue-600 cursor-pointer"
          >
            {otpFlow ? 'Use Username & Password' : 'Use Patient OTP Sign In'}
          </button>
          
          <Link
            to="/register-hospital"
            className="w-full bg-blue-50 border border-blue-200 hover:bg-blue-100 py-2.5 rounded-xl font-bold transition-all text-blue-700 flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>Register Hospital (14-Day Free Trial)</span>
          </Link>
        </div>

      </div>
    </div>
  );
}
