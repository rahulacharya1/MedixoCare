import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { Building2, CheckCircle, XCircle, Loader2, Sparkles, Shield, User, Lock, Mail, Phone, MapPin, ArrowRight } from 'lucide-react';

export default function RegisterHospital() {
  const navigate = useNavigate();
  const { loginUser } = useAuth();
  const { switchSubdomain } = useTenant();

  const [name, setName] = useState('');
  const [subdomainInput, setSubdomainInput] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const [subdomainStatus, setSubdomainStatus] = useState({ checking: false, available: null, message: '' });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sanitize subdomain input (lowercase alphanumeric only)
  const handleSubdomainChange = (e) => {
    const raw = e.target.value;
    const sanitized = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
    setSubdomainInput(sanitized);
  };

  // Real-time debounced availability check
  useEffect(() => {
    if (!subdomainInput || subdomainInput.length < 3) {
      setSubdomainStatus({ checking: false, available: null, message: '' });
      return;
    }

    setSubdomainStatus({ checking: true, available: null, message: 'Checking availability...' });
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(`/api/hospitals/check-subdomain/?subdomain=${subdomainInput}`);
        setSubdomainStatus({
          checking: false,
          available: res.data.available,
          message: res.data.message,
        });
      } catch (err) {
        setSubdomainStatus({
          checking: false,
          available: false,
          message: err.response?.data?.message || 'Error checking subdomain',
        });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [subdomainInput]);

  // Auto-generate subdomain from hospital name if user hasn't manually edited subdomain
  const handleNameChange = (e) => {
    const val = e.target.value;
    setName(val);
    if (!subdomainInput) {
      const autoSub = val.toLowerCase().replace(/[^a-z0-9]/g, '');
      setSubdomainInput(autoSub);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (subdomainStatus.available === false) {
      setErrorMsg('Please choose an available subdomain before registering.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/hospitals/register-hospital/', {
        name,
        subdomain: subdomainInput,
        email,
        phone,
        address,
        admin_name: adminName,
        admin_email: adminEmail || email,
        admin_username: adminUsername,
        admin_password: adminPassword,
      });

      if (response.data.success) {
        switchSubdomain(subdomainInput);
        loginUser(response.data.token, {
          userId: response.data.user?.id,
          username: response.data.user?.username,
          email: response.data.user?.email,
          role: 'HOSPITAL_ADMIN',
          hospital: response.data.hospital,
        });
        navigate('/dashboard/admin');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Hospital registration failed. Please check form details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 text-slate-800 font-sans flex items-center justify-center py-12 px-4 selection:bg-blue-600/10">
      <div className="max-w-3xl w-full bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-10 shadow-xl">
        
        {/* Header */}
        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-600 border border-blue-200 rounded-full text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Instant Setup • 14-Day Free Trial
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
            Register Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">Hospital Workspace</span>
          </h1>
          <p className="text-sm text-slate-500 max-w-lg mx-auto">
            Get instant access to multi-department EMR, doctor availability scheduling, billing, and custom subdomain URL isolation.
          </p>
        </div>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-2xl text-sm font-bold mb-6 flex items-center gap-3">
            <XCircle className="w-5 h-5 shrink-0 text-rose-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Section 1: Hospital Details */}
          <div className="bg-slate-50/80 p-6 rounded-2xl border border-slate-200/80 space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-blue-600 flex items-center gap-2">
              <Building2 className="w-4 h-4" /> Hospital Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Hospital Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apollo Super Speciality"
                  value={name}
                  onChange={handleNameChange}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              {/* Subdomain Input with Visual Locked Suffix */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subdomain Alias *</label>
                <div className="flex items-center">
                  <input
                    type="text"
                    required
                    placeholder="apollo"
                    value={subdomainInput}
                    onChange={handleSubdomainChange}
                    className="w-full bg-white border border-slate-200 rounded-l-xl px-4 py-2.5 text-sm font-mono text-blue-600 font-bold outline-none focus:border-blue-500 transition-colors"
                  />
                  <span className="bg-slate-100 text-slate-600 px-3 py-2.5 border border-l-0 border-slate-200 rounded-r-xl font-mono text-xs font-bold whitespace-nowrap select-none">
                    .medixocare.in
                  </span>
                </div>
                {/* Real-time Subdomain Availability Feedback */}
                <div className="mt-1 text-xs flex items-center gap-1.5 min-h-[18px]">
                  {subdomainStatus.checking && (
                    <span className="text-slate-400 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin text-blue-500" /> Checking subdomain...
                    </span>
                  )}
                  {!subdomainStatus.checking && subdomainStatus.available === true && (
                    <span className="text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Subdomain is available!
                    </span>
                  )}
                  {!subdomainStatus.checking && subdomainStatus.available === false && (
                    <span className="text-rose-600 font-bold flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" /> Subdomain already taken
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Hospital Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    placeholder="contact@hospital.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="+1 800 555 0199"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hospital Address</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="123 Healthcare Ave, City"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Hospital Admin Credentials */}
          <div className="bg-slate-50/80 p-6 rounded-2xl border border-slate-200/80 space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 flex items-center gap-2">
              <Shield className="w-4 h-4" /> Primary Hospital Admin Account
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admin Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Arthur Pendelton"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admin Email</label>
                <input
                  type="email"
                  placeholder="admin@hospital.com"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admin Username *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="hospital_admin"
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admin Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || subdomainStatus.available === false}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-extrabold py-4 rounded-xl text-base transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01]"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Setting up Hospital Workspace...</span>
              </>
            ) : (
              <>
                <span>Register & Open Admin Dashboard</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 font-medium mt-6">
          Already registered?{' '}
          <Link to="/login" className="text-blue-600 hover:underline font-bold">
            Sign into existing hospital workspace
          </Link>
        </p>

      </div>
    </div>
  );
}
