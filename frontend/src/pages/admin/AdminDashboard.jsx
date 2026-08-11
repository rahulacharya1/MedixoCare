import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import TrialExpiryBanner from '../../components/TrialExpiryBanner';
import TrialLockoutModal from '../../components/TrialLockoutModal';
import { 
  Building, Shield, Stethoscope, Plus, Trash2, Check, Activity, Calendar, Clock, PlusCircle, AlertCircle
} from 'lucide-react';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { tenant, refreshTenant } = useTenant();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // Messages
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Hospital CRUD state
  const [hospitalName, setHospitalName] = useState('');
  const [hospitalAddress, setHospitalAddress] = useState('');
  const [hospitalPhone, setHospitalPhone] = useState('');
  const [hospitalEmail, setHospitalEmail] = useState('');

  // Admin Profile CRUD state
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminHospitalId, setAdminHospitalId] = useState('');

  // Doctor CRUD state
  const [doctorName, setDoctorName] = useState('');
  const [doctorQualification, setDoctorQualification] = useState('');
  const [doctorSpecialistId, setDoctorSpecialistId] = useState('');
  const [doctorExperience, setDoctorExperience] = useState('');
  const [doctorUsername, setDoctorUsername] = useState('');
  const [doctorPassword, setDoctorPassword] = useState('');
  const [doctorFees, setDoctorFees] = useState(500);
  const [doctorAvailability, setDoctorAvailability] = useState('');
  const [doctorAbout, setDoctorAbout] = useState('');
  const [doctorImage, setDoctorImage] = useState(null);

  // Specialist CRUD state
  const [specialistName, setSpecialistName] = useState('');
  const [specialistIcon, setSpecialistIcon] = useState(null);

  const fetchDashboardData = async () => {
    try {
      if (user?.role === 'superuser') {
        const response = await axios.get('/api/appointments/admin/dashboard/');
        setDashboardData(response.data);
      } else {
        const docResponse = await axios.get('/api/doctors/admin/doctors/');
        const specResponse = await axios.get('/api/doctors/admin/specialists/');
        setDashboardData({
          doctors: docResponse.data.doctors || [],
          hospitals: docResponse.data.hospitals || [],
          specialists: specResponse.data.specialists || [],
          admin_hospital_id: docResponse.data.admin_hospital_id
        });
      }
    } catch (e) {
      console.error(e);
      setErrorMsg("Failed to load administration dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const handleAddHospital = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/hospitals/admin/hospitals/', {
        name: hospitalName,
        address: hospitalAddress,
        phone: hospitalPhone,
        email: hospitalEmail
      });
      setHospitalName('');
      setHospitalAddress('');
      setHospitalPhone('');
      setHospitalEmail('');
      setSuccessMsg("Hospital added successfully.");
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.name?.[0] || "Failed to add hospital.");
    }
  };

  const handleDeleteHospital = async (id) => {
    if (!window.confirm("Are you sure you want to delete this hospital?")) return;
    try {
      await axios.delete(`/api/hospitals/admin/hospitals/${id}/`);
      setSuccessMsg("Hospital deleted successfully.");
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Delete failed.");
    }
  };

  const handleExtendTrial = async (hospitalId, days) => {
    try {
      const res = await axios.post(`/api/hospitals/admin/hospitals/${hospitalId}/extend-trial/`, { days });
      if (res.data.success) {
        setSuccessMsg(`Successfully extended trial for ${res.data.hospital?.name} by +${days} days!`);
        fetchDashboardData();
        refreshTenant();
      }
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to extend trial.");
    }
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/hospitals/admin/hospital-admins/', {
        username: adminUsername,
        password: adminPassword,
        email: adminEmail,
        hospital_id: adminHospitalId
      });
      setAdminUsername('');
      setAdminPassword('');
      setAdminEmail('');
      setAdminHospitalId('');
      setSuccessMsg("Hospital administrator created successfully.");
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to create administrator.");
    }
  };

  const handleAddSpecialist = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', specialistName);
    if (specialistIcon) {
      formData.append('icon', specialistIcon);
    }
    try {
      await axios.post('/api/doctors/admin/specialists/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSpecialistName('');
      setSpecialistIcon(null);
      setSuccessMsg("Specialist category created successfully.");
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to create specialist.");
    }
  };

  const handleDeleteSpecialist = async (id) => {
    if (!window.confirm("Are you sure you want to delete this specialist category?")) return;
    try {
      await axios.delete(`/api/doctors/admin/specialists/${id}/`);
      setSuccessMsg("Specialist category deleted successfully.");
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Delete failed.");
    }
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', doctorName);
    formData.append('qualification', doctorQualification);
    formData.append('specialist', doctorSpecialistId);
    formData.append('experience', doctorExperience);
    formData.append('username', doctorUsername);
    formData.append('password', doctorPassword);
    formData.append('fees', doctorFees);
    formData.append('availability', doctorAvailability);
    formData.append('about', doctorAbout);
    if (doctorImage) {
      formData.append('image', doctorImage);
    }

    try {
      await axios.post('/api/doctors/admin/doctors/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setDoctorName('');
      setDoctorQualification('');
      setDoctorSpecialistId('');
      setDoctorExperience('');
      setDoctorUsername('');
      setDoctorPassword('');
      setDoctorFees(500);
      setDoctorAvailability('');
      setDoctorAbout('');
      setDoctorImage(null);
      setSuccessMsg("Doctor profile added successfully.");
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to add doctor profile.");
    }
  };

  const handleDeleteDoctor = async (id) => {
    if (!window.confirm("Are you sure you want to delete this doctor profile?")) return;
    try {
      await axios.delete(`/api/doctors/admin/doctors/${id}/`);
      setSuccessMsg("Doctor profile deleted successfully.");
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || "Delete failed.");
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
    <div className="flex-1 bg-slate-50 text-slate-800 pb-12">
      
      {/* 14-Day Free Trial Banner for Hospital Admin */}
      {['HOSPITAL_ADMIN', 'admin'].includes(user?.role) && tenant && (
        <TrialExpiryBanner
          daysRemaining={tenant.days_remaining ?? 14}
          isExpired={tenant.is_trial_expired || tenant.subscription_status === 'EXPIRED'}
          subscriptionStatus={tenant.subscription_status || 'TRIAL'}
          onUpgradeClick={() => setShowUpgradeModal(true)}
        />
      )}

      {/* Trial Expiry Lockout Modal */}
      <TrialLockoutModal
        isOpen={
          (showUpgradeModal || tenant?.is_trial_expired || tenant?.subscription_status === 'EXPIRED') &&
          ['HOSPITAL_ADMIN', 'admin'].includes(user?.role)
        }
        hospitalName={tenant?.name}
        onSelectPlan={(plan) => {
          alert(`Subscribed to ${plan.toUpperCase()} plan successfully! Workspace unlocked.`);
          setShowUpgradeModal(false);
          refreshTenant();
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">

        
        <div className="border-b border-slate-200 pb-4 mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-slate-900 flex items-center space-x-2">
              <Shield className="text-blue-600" />
              <span>MedixoCare Admin Portal</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Role: <span className="font-bold text-blue-600 capitalize">{user?.role}</span>
            </p>
          </div>
        </div>

        {successMsg && (
          <div className="bg-teal-50 border border-teal-200 text-teal-700 p-4 rounded-xl flex items-center space-x-2 text-sm mb-6">
            <Check className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {user?.role === 'superuser' ? (
          <div className="space-y-8">
            <div className="flex space-x-2 border-b border-slate-200">
              <button 
                onClick={() => setActiveTab('overview')} 
                className={`py-3 px-6 text-sm font-bold border-b-2 cursor-pointer transition-all ${
                  activeTab === 'overview' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-900'
                }`}
              >
                System Overview
              </button>
              <button 
                onClick={() => setActiveTab('hospitals')} 
                className={`py-3 px-6 text-sm font-bold border-b-2 cursor-pointer transition-all ${
                  activeTab === 'hospitals' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-900'
                }`}
              >
                Hospitals Manager
              </button>
              <button 
                onClick={() => setActiveTab('admins')} 
                className={`py-3 px-6 text-sm font-bold border-b-2 cursor-pointer transition-all ${
                  activeTab === 'admins' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-900'
                }`}
              >
                Administrators Manager
              </button>
            </div>

            {activeTab === 'overview' && dashboardData && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200 p-5 rounded-2xl text-center shadow-sm">
                    <Building className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Hospitals</span>
                    <span className="text-2xl font-black text-slate-900">{dashboardData.hospital_count}</span>
                  </div>
                  <div className="bg-white border border-slate-200 p-5 rounded-2xl text-center shadow-sm">
                    <Stethoscope className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Doctors</span>
                    <span className="text-2xl font-black text-slate-900">{dashboardData.doctor_count}</span>
                  </div>
                  <div className="bg-white border border-slate-200 p-5 rounded-2xl text-center shadow-sm">
                    <Calendar className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Appointments</span>
                    <span className="text-2xl font-black text-slate-900">{dashboardData.appointment_count}</span>
                  </div>
                  <div className="bg-white border border-slate-200 p-5 rounded-2xl text-center shadow-sm">
                    <Activity className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Active Patients</span>
                    <span className="text-2xl font-black text-slate-900">{dashboardData.patient_count}</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="font-bold text-base mb-4 flex items-center space-x-2 border-b border-slate-100 pb-2 text-slate-900">
                    <Activity className="h-5 w-5 text-blue-600" />
                    <span>Recent Administrative Logs</span>
                  </h3>
                  <div className="space-y-3">
                    {dashboardData.recent_activity_logs?.map((log) => (
                      <div key={log.id} className="text-xs bg-slate-50 border border-slate-200 p-3 rounded-xl flex justify-between items-center text-slate-700">
                        <div>
                          <span className="font-bold text-blue-600">@{log.actor}</span>
                          <span className="text-slate-500 ml-1.5">{log.description}</span>
                        </div>
                        <span className="text-slate-400">{new Date(log.created_at).toLocaleTimeString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'hospitals' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm h-fit">
                  <h3 className="font-bold text-base mb-4 text-blue-600 flex items-center space-x-2">
                    <Plus className="h-5 w-5" />
                    <span>Add Hospital branch</span>
                  </h3>
                  <form onSubmit={handleAddHospital} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Branch Name</label>
                      <input 
                        type="text" required value={hospitalName} onChange={(e) => setHospitalName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Address</label>
                      <input 
                        type="text" required value={hospitalAddress} onChange={(e) => setHospitalAddress(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Phone</label>
                        <input 
                          type="text" required value={hospitalPhone} onChange={(e) => setHospitalPhone(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Email</label>
                        <input 
                          type="email" required value={hospitalEmail} onChange={(e) => setHospitalEmail(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                        />
                      </div>
                    </div>
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl text-xs cursor-pointer shadow-md shadow-blue-200">
                      Create Hospital
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="font-bold text-base mb-4 text-slate-900 flex items-center justify-between">
                    <span>Registered Centers & Free Trial Management</span>
                    <span className="text-xs text-slate-400 font-normal">Super Admin Controls</span>
                  </h3>
                  <div className="space-y-3">
                    {dashboardData?.super_dashboard?.overview_rows?.map((row, i) => (
                      <div key={i} className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-slate-900">{row.name}</h4>
                            <span className="text-[10px] font-mono bg-cyan-100 text-cyan-800 font-bold px-2 py-0.5 rounded-md">
                              {row.subdomain || 'alias'}.medixocare.in
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              row.is_trial_expired ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {row.subscription_status || 'TRIAL'} ({row.days_remaining ?? 14} days left)
                            </span>
                          </div>
                          <div className="flex space-x-4 mt-2 text-slate-500 font-medium text-[11px]">
                            <span>Doctors: {row.doctor_total}</span>
                            <span>Patients: {row.patient_total}</span>
                            <span>Appointments: {row.appointment_total}</span>
                            <span>Revenue: ${row.revenue_total}</span>
                          </div>
                        </div>

                        {/* Super Admin Trial Extension Controls */}
                        <div className="flex items-center gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                          <span className="text-[10px] font-bold text-slate-400 mr-1">Add Trial:</span>
                          <button
                            onClick={() => handleExtendTrial(row.id, 7)}
                            className="bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white border border-blue-200 font-bold px-2.5 py-1 rounded-lg text-[10px] transition cursor-pointer"
                          >
                            +7 Days
                          </button>
                          <button
                            onClick={() => handleExtendTrial(row.id, 14)}
                            className="bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-200 font-bold px-2.5 py-1 rounded-lg text-[10px] transition cursor-pointer"
                          >
                            +14 Days
                          </button>
                          <button
                            onClick={() => handleExtendTrial(row.id, 30)}
                            className="bg-purple-50 hover:bg-purple-600 text-purple-600 hover:text-white border border-purple-200 font-bold px-2.5 py-1 rounded-lg text-[10px] transition cursor-pointer"
                          >
                            +30 Days
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'admins' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm h-fit">
                  <h3 className="font-bold text-base mb-4 text-blue-600 flex items-center space-x-2">
                    <Plus className="h-5 w-5" />
                    <span>Register Hospital Admin</span>
                  </h3>
                  <form onSubmit={handleAddAdmin} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Username</label>
                      <input 
                        type="text" required value={adminUsername} onChange={(e) => setAdminUsername(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Email</label>
                      <input 
                        type="email" required value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Password</label>
                      <input 
                        type="password" required value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Assign Hospital</label>
                      <select 
                        required value={adminHospitalId} onChange={(e) => setAdminHospitalId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-700 outline-none"
                      >
                        <option value="">Choose Hospital</option>
                        {dashboardData.hospitals?.map(h => (
                          <option key={h.id} value={h.id}>{h.name}</option>
                        ))}
                      </select>
                    </div>
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl text-xs cursor-pointer shadow-md shadow-blue-200">
                      Register Administrator
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="font-bold text-base mb-4 text-slate-900">Hospital Admins List</h3>
                  <div className="space-y-3">
                    <p className="text-xs text-slate-400">Administrator users can configure doctors and specialties schedules in their assigned centers.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Hospital Admin Layout */
          <div className="space-y-8">
            <div className="flex space-x-2 border-b border-slate-200">
              <button 
                onClick={() => setActiveTab('doctors')} 
                className={`py-3 px-6 text-sm font-bold border-b-2 cursor-pointer transition-all ${
                  activeTab === 'doctors' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-900'
                }`}
              >
                Doctors Profile Directory
              </button>
              <button 
                onClick={() => setActiveTab('specialists')} 
                className={`py-3 px-6 text-sm font-bold border-b-2 cursor-pointer transition-all ${
                  activeTab === 'specialists' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-900'
                }`}
              >
                Clinic Specialists Manager
              </button>
            </div>

            {activeTab === 'specialists' && dashboardData && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm h-fit">
                  <h3 className="font-bold text-base mb-4 text-blue-600 flex items-center space-x-2">
                    <Plus className="h-5 w-5" />
                    <span>Add Specialist category</span>
                  </h3>
                  <form onSubmit={handleAddSpecialist} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Name</label>
                      <input 
                        type="text" required value={specialistName} onChange={(e) => setSpecialistName(e.target.value)}
                        placeholder="e.g. Cardiology"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Icon Image</label>
                      <input 
                        type="file" onChange={(e) => setSpecialistIcon(e.target.files[0])}
                        className="text-xs text-slate-500 outline-none file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-600 cursor-pointer"
                      />
                    </div>
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer shadow-md shadow-blue-200">
                      Create Specialist
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="font-bold text-base mb-4 text-slate-900">Specialist departments</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {dashboardData.specialists?.map((spec) => (
                      <div key={spec.id} className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between text-xs text-slate-700 font-semibold">
                        <span>{spec.name}</span>
                        <button 
                          onClick={() => handleDeleteSpecialist(spec.id)}
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'doctors' && dashboardData && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm h-fit">
                  <h3 className="font-bold text-base mb-4 text-blue-600 flex items-center space-x-2">
                    <Plus className="h-5 w-5" />
                    <span>Create Doctor Profile</span>
                  </h3>
                  <form onSubmit={handleAddDoctor} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Name</label>
                      <input 
                        type="text" required value={doctorName} onChange={(e) => setDoctorName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Username</label>
                        <input 
                          type="text" required value={doctorUsername} onChange={(e) => setDoctorUsername(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Password</label>
                        <input 
                          type="password" required value={doctorPassword} onChange={(e) => setDoctorPassword(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Specialty</label>
                      <select 
                        required value={doctorSpecialistId} onChange={(e) => setDoctorSpecialistId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-700 outline-none"
                      >
                        <option value="">Choose department</option>
                        {dashboardData.specialists?.map(spec => (
                          <option key={spec.id} value={spec.id}>{spec.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Experience (yrs)</label>
                        <input 
                          type="number" required value={doctorExperience} onChange={(e) => setDoctorExperience(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Fees (₹)</label>
                        <input 
                          type="number" required value={doctorFees} onChange={(e) => setDoctorFees(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Standard Availability</label>
                      <input 
                        type="text" value={doctorAvailability} onChange={(e) => setDoctorAvailability(e.target.value)}
                        placeholder="Mon-Fri (09:00 - 17:00)"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Qualifications</label>
                      <input 
                        type="text" required value={doctorQualification} onChange={(e) => setDoctorQualification(e.target.value)}
                        placeholder="e.g. MBBS, MD Cardiology"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">About Doctor</label>
                      <textarea 
                        value={doctorAbout} onChange={(e) => setDoctorAbout(e.target.value)}
                        rows="2"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 outline-none resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Doctor Photo</label>
                      <input 
                        type="file" onChange={(e) => setDoctorImage(e.target.files[0])}
                        className="text-xs text-slate-500 outline-none file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-600 cursor-pointer"
                      />
                    </div>
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer shadow-md shadow-blue-200">
                      Add Doctor to Directory
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="font-bold text-base mb-4 text-slate-900">Doctors Directory</h3>
                  <div className="space-y-3">
                    {dashboardData.doctors?.map((doc) => (
                      <div key={doc.id} className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between text-xs text-slate-700 font-semibold">
                        <div className="flex items-center space-x-3">
                          {doc.image && <img src={doc.image} alt={doc.name} className="h-10 w-10 rounded-lg object-cover border border-slate-200 shrink-0" />}
                          <div>
                            <h4 className="font-bold text-sm text-slate-900">Dr. {doc.name}</h4>
                            <p className="text-[10px] text-blue-600 font-bold">{doc.specialist_detail?.name}</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleDeleteDoctor(doc.id)}
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
