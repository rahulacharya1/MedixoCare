import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TenantProvider } from './context/TenantContext';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Pages (Domain Organized)
import Home from './pages/public/Home';
import About from './pages/public/About';
import Contact from './pages/public/Contact';

import Login from './pages/auth/Login';
import RegisterHospital from './pages/auth/RegisterHospital';
import VerifyOtp from './pages/auth/VerifyOtp';

import CompleteProfile from './pages/patient/CompleteProfile';
import PatientDashboard from './pages/patient/PatientDashboard';
import PatientProfile from './pages/patient/PatientProfile';
import BookAppointment from './pages/patient/BookAppointment';

import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorAvailability from './pages/doctor/DoctorAvailability';
import DoctorProfile from './pages/doctor/DoctorProfile';
import DoctorSearch from './pages/doctor/DoctorSearch';

import AdminDashboard from './pages/admin/AdminDashboard';

import NurseDashboard from './pages/staff/NurseDashboard';
import PharmacyDashboard from './pages/staff/PharmacyDashboard';
import BillingDashboard from './pages/staff/BillingDashboard';


// Protected Route Wrapper with normalized role checking
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0) {
    const userRoleNormalized = (user.role || '').toUpperCase();
    const isAllowed = allowedRoles.some(r => r.toUpperCase() === userRoleNormalized);
    
    if (!isAllowed) {
      if (['PATIENT'].includes(userRoleNormalized)) return <Navigate to="/dashboard/patient" replace />;
      if (['DOCTOR'].includes(userRoleNormalized)) return <Navigate to="/dashboard/doctor" replace />;
      if (['NURSE'].includes(userRoleNormalized)) return <Navigate to="/dashboard/nurse" replace />;
      if (['PHARMACIST'].includes(userRoleNormalized)) return <Navigate to="/dashboard/pharmacy" replace />;
      if (['ACCOUNTANT'].includes(userRoleNormalized)) return <Navigate to="/dashboard/billing" replace />;
      return <Navigate to="/dashboard/admin" replace />;
    }
  }

  return children;
};

function AppContent() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-800 selection:bg-blue-600/10 selection:text-blue-600">
      <Navbar />
      <main className="flex-1 flex flex-col">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register-hospital" element={<RegisterHospital />} />

          <Route path="/verify-otp" element={<VerifyOtp />} />
          <Route path="/doctors/:slug" element={<DoctorProfile />} />
          <Route path="/search" element={<DoctorSearch />} />
          <Route path="/specialist/:specialistId" element={<DoctorSearch />} />

          {/* Patient Routes */}
          <Route path="/complete-profile" element={
            <ProtectedRoute allowedRoles={['PATIENT', 'patient']}>
              <CompleteProfile />
            </ProtectedRoute>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute allowedRoles={['PATIENT', 'patient']}>
              <PatientDashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/patient" element={
            <ProtectedRoute allowedRoles={['PATIENT', 'patient']}>
              <PatientDashboard />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute allowedRoles={['PATIENT', 'patient']}>
              <PatientProfile />
            </ProtectedRoute>
          } />
          <Route path="/book/:slug" element={
            <ProtectedRoute allowedRoles={['PATIENT', 'patient']}>
              <BookAppointment />
            </ProtectedRoute>
          } />

          {/* Doctor Routes */}
          <Route path="/doctor-dashboard" element={
            <ProtectedRoute allowedRoles={['DOCTOR', 'doctor']}>
              <DoctorDashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/doctor" element={
            <ProtectedRoute allowedRoles={['DOCTOR', 'doctor']}>
              <DoctorDashboard />
            </ProtectedRoute>
          } />
          <Route path="/doctor-availability" element={
            <ProtectedRoute allowedRoles={['DOCTOR', 'doctor']}>
              <DoctorAvailability />
            </ProtectedRoute>
          } />

          {/* Staff Specific Routes */}
          <Route path="/dashboard/nurse" element={
            <ProtectedRoute allowedRoles={['NURSE', 'nurse']}>
              <NurseDashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/pharmacy" element={
            <ProtectedRoute allowedRoles={['PHARMACIST', 'pharmacist']}>
              <PharmacyDashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/billing" element={
            <ProtectedRoute allowedRoles={['ACCOUNTANT', 'accountant']}>
              <BillingDashboard />
            </ProtectedRoute>
          } />

          {/* Admin & Superuser Routes */}
          <Route path="/admin-dashboard" element={
            <ProtectedRoute allowedRoles={['HOSPITAL_ADMIN', 'admin', 'superuser', 'SUPERADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/admin" element={
            <ProtectedRoute allowedRoles={['HOSPITAL_ADMIN', 'admin', 'superuser', 'SUPERADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />

          {/* Fallback Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <TenantProvider>
          <AppContent />
        </TenantProvider>
      </AuthProvider>
    </Router>
  );
}

