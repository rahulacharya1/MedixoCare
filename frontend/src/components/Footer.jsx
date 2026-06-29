import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user, logoutUser } = useAuth();

  return (
    <footer className="bg-slate-950 text-gray-300 pt-16 pb-8 border-t border-slate-900 font-sans">
      <div className="max-w-7xl mx-auto px-4 grid gap-12 sm:grid-cols-2 lg:grid-cols-4">

        {/* Column 1: Info & Socials */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-900/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"></path>
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-white tracking-tight">Medixo<span className="text-blue-500">Care</span></h3>
          </div>
          <p className="text-sm leading-relaxed text-gray-400">
            Revolutionizing healthcare with seamless digital experiences. Trusted by thousands for professional medical care and instant consultations.
          </p>
          <div className="flex space-x-4 pt-2">
            <a href="#" className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-all duration-300">
              <svg className="w-5 h-5 text-gray-400 hover:text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/>
              </svg>
            </a>
            <a href="#" className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center hover:bg-blue-400 hover:text-white transition-all duration-300">
              <svg className="w-5 h-5 text-gray-400 hover:text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/>
              </svg>
            </a>
            <a href="#" className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center hover:bg-pink-600 hover:text-white transition-all duration-300">
              <svg className="w-5 h-5 text-gray-400 hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" strokeWidth="2"/>
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" strokeWidth="2"/>
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" strokeWidth="2"/>
              </svg>
            </a>
          </div>
        </div>

        {/* Column 2: Our Services */}
        <div>
          <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-xs">Our Services</h4>
          <ul className="space-y-4 text-sm">
            <li><Link to="/search?specialist=Cardiology" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Cardiology</Link></li>
            <li><Link to="/search?specialist=Neurology" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Neurology</Link></li>
            <li><Link to="/search?specialist=Pediatrics" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Pediatrics</Link></li>
            <li><Link to="/search?specialist=Dental" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Dental Care</Link></li>
          </ul>
        </div>

        {/* Column 3: Quick Links */}
        <div>
          <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-xs">Quick Links</h4>
          <ul className="space-y-4 text-sm">
            <li><Link to="/" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Home</Link></li>
            <li><Link to="/about" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Contact</Link></li>
            <li><Link to="/search" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Find Doctors</Link></li>
            
            {user ? (
              <>
                {user.role === 'patient' && (
                  <>
                    <li><Link to="/dashboard" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">My Profile</Link></li>
                    <li><Link to="/dashboard" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">My Appointments</Link></li>
                  </>
                )}
                {user.role === 'doctor' && (
                  <li><Link to="/doctor-dashboard" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Doctor Dashboard</Link></li>
                )}
                {(user.role === 'admin' || user.role === 'superuser') && (
                  <li><Link to="/admin-dashboard" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Admin Dashboard</Link></li>
                )}
                <li>
                  <button onClick={logoutUser} className="hover:text-rose-400 hover:translate-x-1 inline-block transition-all text-rose-400 font-semibold cursor-pointer">
                    Logout
                  </button>
                </li>
              </>
            ) : (
              <>
                <li><Link to="/login" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-gray-400 hover:text-white">Sign In</Link></li>
                <li><Link to="/login?action=otp" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all font-semibold text-blue-500">Register</Link></li>
              </>
            )}
          </ul>
        </div>

        {/* Column 4: Get In Touch */}
        <div className="space-y-6">
          <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-xs">Get In Touch</h4>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="text-blue-500 mt-1">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" strokeWidth="2"/>
                </svg>
              </span>
              <p className="text-sm">+91 99999 99999</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-blue-500 mt-1">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" stroke-width="2"/>
                </svg>
              </span>
              <p className="text-sm">support.medixocare@gmail.com</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-blue-500 mt-1">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" stroke-width="2"/>
                  <path d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" stroke-width="2"/>
                </svg>
              </span>
              <p className="text-sm">Bihar, India</p>
            </div>
          </div>
        </div>

      </div>

      <div className="max-w-7xl mx-auto px-4 mt-16 pt-8 border-t border-slate-900">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-medium text-gray-500">
          <p>© 2026 MedixoCare Hospital. Made with ❤️ for better health.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white transition">Privacy Policy</a>
            <a href="#" class="hover:text-white transition">Terms of Service</a>
            <a href="#" class="hover:text-white transition">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
