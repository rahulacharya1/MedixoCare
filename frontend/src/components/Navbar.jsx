import React, { useState } from 'react';
import { Link as RouterLink, useNavigate as useRouterNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logoutUser } = useAuth();
  const navigate = useRouterNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logoutUser();
    setMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 transition-all duration-300">
      <nav className="bg-white/70 backdrop-blur-lg border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            
            {/* Brand Logo */}
            <div className="flex items-center gap-2 group cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg group-hover:rotate-12 transition-transform">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"></path>
                </svg>
              </div>
              <RouterLink to="/" className="text-2xl font-black tracking-tight text-gray-800">
                Medixo<span className="text-blue-600">Care</span>
              </RouterLink>
            </div>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center space-x-8">
              <RouterLink to="/" className="text-gray-600 font-bold hover:text-blue-600 transition">Home</RouterLink>
              <RouterLink to="/search" className="text-gray-600 font-bold hover:text-blue-600 transition">Find Doctors</RouterLink>
              <RouterLink to="/about" className="text-gray-600 font-bold hover:text-blue-600 transition">About Us</RouterLink>
              <RouterLink to="/contact" className="text-gray-600 font-bold hover:text-blue-600 transition">Contact</RouterLink>
              
              {user ? (
                <>
                  <div className="h-6 w-px bg-gray-200"></div>
                  <div className="flex items-center gap-4">
                    <div className="text-right hidden lg:block">
                      <p className="text-sm font-bold text-gray-800">
                        Hello, {user.username}
                      </p>
                    </div>
                    {user.role === 'patient' && (
                      <RouterLink to="/dashboard" className="bg-green-50 text-green-600 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-green-600 hover:text-white transition-all duration-300">
                        Profile
                      </RouterLink>
                    )}
                    {user.role === 'doctor' && (
                      <RouterLink to="/doctor-dashboard" className="bg-indigo-50 text-indigo-600 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-600 hover:text-white transition-all duration-300">
                        Doctor Dashboard
                      </RouterLink>
                    )}
                    {(user.role === 'admin' || user.role === 'superuser') && (
                      <RouterLink to="/admin-dashboard" className="bg-blue-50 text-blue-600 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-600 hover:text-white transition-all duration-300">
                        Admin Dashboard
                      </RouterLink>
                    )}
                    
                    <button 
                      onClick={handleLogout}
                      className="bg-rose-50 text-rose-600 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-rose-600 hover:text-white transition-all duration-300 cursor-pointer"
                    >
                      Logout
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <RouterLink to="/login" className="text-gray-850 font-bold hover:text-blue-600 transition">
                    Sign In
                  </RouterLink>
                  <RouterLink to="/login?action=otp" className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 hover:-translate-y-0.5 transition-all">
                    Get Started
                  </RouterLink>
                </>
              )}
            </div>

            {/* Mobile Hamburger Button */}
            <div className="md:hidden flex items-center">
              <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-colors focus:outline-none cursor-pointer"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {mobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path>
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16m-7 6h7"></path>
                  )}
                </svg>
              </button>
            </div>

          </div>
        </div>

        {/* Mobile Navigation Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-55 border-gray-100 animate-fade-in-down">
            <div className="px-4 pt-4 pb-6 space-y-3">
              <RouterLink 
                to="/" 
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-gray-700 font-bold hover:bg-blue-50 hover:text-blue-600 rounded-xl transition"
              >
                Home
              </RouterLink>
              <RouterLink 
                to="/search" 
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-gray-700 font-bold hover:bg-blue-50 hover:text-blue-600 rounded-xl transition"
              >
                Find Doctors
              </RouterLink>
              <RouterLink 
                to="/about" 
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-gray-700 font-bold hover:bg-blue-50 hover:text-blue-600 rounded-xl transition"
              >
                About Us
              </RouterLink>
              <RouterLink 
                to="/contact" 
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 text-gray-700 font-bold hover:bg-blue-50 hover:text-blue-600 rounded-xl transition"
              >
                Contact
              </RouterLink>

              {user ? (
                <>
                  <div className="p-4 bg-blue-50 rounded-2xl flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                      {user.username.substring(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{user.username}</p>
                      <p className="text-xs text-gray-500">Active Profile Session</p>
                    </div>
                  </div>

                  {user.role === 'patient' && (
                    <RouterLink 
                      to="/dashboard" 
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-4 py-3 text-emerald-700 font-bold hover:bg-emerald-50 rounded-xl transition"
                    >
                      Patient Dashboard
                    </RouterLink>
                  )}
                  {user.role === 'doctor' && (
                    <RouterLink 
                      to="/doctor-dashboard" 
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-4 py-3 text-indigo-700 font-bold hover:bg-indigo-50 rounded-xl transition"
                    >
                      Doctor Dashboard
                    </RouterLink>
                  )}
                  {(user.role === 'admin' || user.role === 'superuser') && (
                    <RouterLink 
                      to="/admin-dashboard" 
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-4 py-3 text-blue-700 font-bold hover:bg-blue-50 rounded-xl transition"
                    >
                      Admin Dashboard
                    </RouterLink>
                  )}
                  
                  <button 
                    onClick={handleLogout}
                    className="w-full text-left block px-4 py-3 text-rose-600 font-bold hover:bg-rose-50 rounded-xl transition cursor-pointer"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <RouterLink 
                    to="/login" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-3 text-gray-700 font-bold hover:bg-blue-50 rounded-xl transition"
                  >
                    Sign In
                  </RouterLink>
                  <RouterLink 
                    to="/login?action=otp" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-4 bg-blue-600 text-white text-center font-bold rounded-2xl shadow-lg transition"
                  >
                    Create Account
                  </RouterLink>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
