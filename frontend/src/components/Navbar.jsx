import React, { useState } from 'react';
import { Link as RouterLink, useNavigate as useRouterNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, LogOut, Menu, X, Activity } from 'lucide-react';

export default function Navbar() {
  const { user, logoutUser } = useAuth();
  const navigate = useRouterNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logoutUser();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const getDashboardRoute = () => {
    if (!user) return '/login';
    const r = (user.role || '').toUpperCase();
    if (['DOCTOR'].includes(r)) return '/dashboard/doctor';
    if (['PATIENT'].includes(r)) return '/dashboard/patient';
    if (['NURSE'].includes(r)) return '/dashboard/nurse';
    if (['PHARMACIST'].includes(r)) return '/dashboard/pharmacy';
    if (['ACCOUNTANT'].includes(r)) return '/dashboard/billing';
    return '/dashboard/admin';
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 transition-all duration-300">
      <nav className="bg-white/85 backdrop-blur-xl border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            
            {/* Brand Logo */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 group cursor-pointer" onClick={() => navigate('/')}>
                <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-all duration-300">
                  <Activity className="w-6 h-6 text-white" />
                </div>
                <RouterLink to="/" className="text-2xl font-black tracking-tight text-slate-900 font-sans">
                  Medixo<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">Care</span>
                </RouterLink>
              </div>
            </div>

            {/* Desktop Navigation Links */}
            <div className="hidden lg:flex items-center space-x-8">
              <RouterLink 
                to="/" 
                className={`text-sm font-bold transition-all relative py-1 ${
                  isActive('/') ? 'text-blue-600' : 'text-slate-600 hover:text-blue-600'
                }`}
              >
                Home
                {isActive('/') && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full"></span>}
              </RouterLink>

              <RouterLink 
                to="/search" 
                className={`text-sm font-bold transition-all relative py-1 ${
                  isActive('/search') ? 'text-blue-600' : 'text-slate-600 hover:text-blue-600'
                }`}
              >
                Find Doctors
                {isActive('/search') && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full"></span>}
              </RouterLink>

              <RouterLink 
                to="/about" 
                className={`text-sm font-bold transition-all relative py-1 ${
                  isActive('/about') ? 'text-blue-600' : 'text-slate-600 hover:text-blue-600'
                }`}
              >
                About Us
                {isActive('/about') && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full"></span>}
              </RouterLink>

              <RouterLink 
                to="/contact" 
                className={`text-sm font-bold transition-all relative py-1 ${
                  isActive('/contact') ? 'text-blue-600' : 'text-slate-600 hover:text-blue-600'
                }`}
              >
                Contact
                {isActive('/contact') && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full"></span>}
              </RouterLink>
            </div>

            {/* Desktop Right Actions */}
            <div className="hidden lg:flex items-center space-x-4">
              {user ? (
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-900 leading-tight">
                      {user.username}
                    </p>
                    <p className="text-[10px] text-blue-600 font-extrabold uppercase tracking-wider">{user.role}</p>
                  </div>

                  <RouterLink 
                    to={getDashboardRoute()} 
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-extrabold shadow-md shadow-blue-500/20 transition-all flex items-center gap-1.5 cursor-pointer hover:scale-[1.02]"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Dashboard</span>
                  </RouterLink>
                  
                  <button 
                    onClick={handleLogout}
                    className="bg-rose-50 text-rose-600 px-3 py-2 rounded-xl text-xs font-bold hover:bg-rose-600 hover:text-white transition-all cursor-pointer"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <RouterLink to="/login" className="text-slate-700 font-bold hover:text-blue-600 transition text-sm px-2">
                    Sign In
                  </RouterLink>
                  <RouterLink 
                    to="/register-hospital" 
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-extrabold shadow-md shadow-blue-500/20 hover:scale-[1.02] transition-all"
                  >
                    Register Hospital
                  </RouterLink>
                </>
              )}
            </div>

            {/* Mobile Hamburger Button */}
            <div className="lg:hidden flex items-center">
              <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-colors focus:outline-none cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>

          </div>
        </div>

        {/* Mobile Navigation Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white/95 backdrop-blur-xl border-t border-slate-200/80 animate-fade-in">
            <div className="px-4 pt-4 pb-6 space-y-2">
              <RouterLink 
                to="/" 
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-slate-700 font-bold hover:bg-blue-50 hover:text-blue-600 rounded-xl transition"
              >
                Home
              </RouterLink>
              <RouterLink 
                to="/search" 
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-slate-700 font-bold hover:bg-blue-50 hover:text-blue-600 rounded-xl transition"
              >
                Find Doctors
              </RouterLink>
              <RouterLink 
                to="/about" 
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-slate-700 font-bold hover:bg-blue-50 hover:text-blue-600 rounded-xl transition"
              >
                About Us
              </RouterLink>
              <RouterLink 
                to="/contact" 
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-slate-700 font-bold hover:bg-blue-50 hover:text-blue-600 rounded-xl transition"
              >
                Contact
              </RouterLink>

              {user ? (
                <>
                  <div className="p-4 bg-blue-50/80 border border-blue-100 rounded-2xl flex items-center gap-3.5 my-2">
                    <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-sm shadow-md">
                      {user.username.substring(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{user.username}</p>
                      <p className="text-xs text-blue-600 font-bold uppercase">{user.role}</p>
                    </div>
                  </div>

                  <RouterLink 
                    to={getDashboardRoute()} 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-3 bg-blue-600 text-white font-bold rounded-xl text-center shadow-md transition"
                  >
                    Go to Dashboard
                  </RouterLink>
                  
                  <button 
                    onClick={handleLogout}
                    className="w-full text-center block px-4 py-3 text-rose-600 font-bold hover:bg-rose-50 rounded-xl transition cursor-pointer"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="pt-2 space-y-2">
                  <RouterLink 
                    to="/login" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-3 text-slate-800 font-bold text-center border border-slate-200 rounded-xl hover:bg-slate-50 transition"
                  >
                    Sign In
                  </RouterLink>
                  <RouterLink 
                    to="/register-hospital" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-3.5 bg-blue-600 text-white text-center font-bold rounded-xl shadow-lg transition"
                  >
                    Register Hospital
                  </RouterLink>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
