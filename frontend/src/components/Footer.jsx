import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, Phone, Mail, MapPin, Sparkles, ShieldCheck, Heart, ArrowRight } from 'lucide-react';

export default function Footer() {
  const { user, logoutUser } = useAuth();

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

  return (
    <footer className="bg-slate-950 text-slate-400 pt-16 pb-8 border-t border-slate-900 font-sans selection:bg-blue-600/30 selection:text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-12 sm:grid-cols-2 lg:grid-cols-4">

        {/* Column 1: Info & Socials */}
        <div className="space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-cyan-400 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-2xl font-black text-white tracking-tight">Medixo<span className="text-blue-500">Care</span></h3>
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            Intelligent multi-tenant EMR operating system. Streamlining clinical workflows, patient scheduling, billing, and pharmacy fulfillment in one workspace.
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>HIPAA Compliant & Encrypted</span>
          </div>
        </div>

        {/* Column 2: Specialties & Services */}
        <div>
          <h4 className="text-white font-extrabold mb-5 uppercase tracking-widest text-xs">Specialties</h4>
          <ul className="space-y-3 text-sm">
            <li><Link to="/search?specialist=Cardiology" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-slate-400">Cardiology & Heart Care</Link></li>
            <li><Link to="/search?specialist=Neurology" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-slate-400">Neurology Services</Link></li>
            <li><Link to="/search?specialist=Pediatrics" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-slate-400">Pediatric Healthcare</Link></li>
            <li><Link to="/search?specialist=Dental" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-slate-400">Dental Care & Orthodontics</Link></li>
            <li><Link to="/register-hospital" className="hover:text-cyan-400 hover:translate-x-1 inline-flex items-center gap-1 transition-all text-cyan-400 font-bold pt-1">
              <Sparkles className="w-3.5 h-3.5" /> 14-Day Free Hospital Trial
            </Link></li>
          </ul>
        </div>

        {/* Column 3: Navigation Links */}
        <div>
          <h4 className="text-white font-extrabold mb-5 uppercase tracking-widest text-xs">Quick Links</h4>
          <ul className="space-y-3 text-sm">
            <li><Link to="/" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-slate-400">Home</Link></li>
            <li><Link to="/about" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-slate-400">About Platform</Link></li>
            <li><Link to="/contact" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-slate-400">Support & Contact</Link></li>
            <li><Link to="/search" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-slate-400">Find Doctors</Link></li>
            
            {user ? (
              <>
                <li>
                  <Link to={getDashboardRoute()} className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all font-bold text-blue-400">
                    My Workspace Dashboard
                  </Link>
                </li>
                <li>
                  <button onClick={logoutUser} className="hover:text-rose-400 hover:translate-x-1 inline-block transition-all text-rose-400 font-bold cursor-pointer">
                    Sign Out ({user.username})
                  </button>
                </li>
              </>
            ) : (
              <>
                <li><Link to="/login" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all text-slate-400">Sign In</Link></li>
                <li><Link to="/register-hospital" className="hover:text-blue-400 hover:translate-x-1 inline-block transition-all font-bold text-blue-500">Hospital Registration</Link></li>
              </>
            )}
          </ul>
        </div>

        {/* Column 4: Get In Touch */}
        <div className="space-y-5">
          <h4 className="text-white font-extrabold mb-5 uppercase tracking-widest text-xs">24/7 Helpline & Support</h4>
          <div className="space-y-3.5 text-sm">
            <div className="flex items-center gap-3 bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <Phone className="w-5 h-5 text-blue-500 shrink-0" />
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-500">Emergency Helpline</div>
                <div className="font-bold text-white text-xs">+91 99999 99999</div>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <Mail className="w-5 h-5 text-emerald-500 shrink-0" />
              <div className="overflow-hidden">
                <div className="text-[10px] uppercase font-bold text-slate-500">Support Email</div>
                <div className="font-bold text-white text-xs truncate">support.medixocare@gmail.com</div>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <MapPin className="w-5 h-5 text-purple-500 shrink-0" />
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-500">Global Head Office</div>
                <div className="font-bold text-white text-xs">Tech Park, Bihar, India</div>
              </div>
            </div>
          </div>
        </div>

      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 pt-8 border-t border-slate-900">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-medium text-slate-500">
          <p>© 2026 MedixoCare Health Technologies. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-slate-300 transition">About</Link>
            <Link to="/contact" className="hover:text-slate-300 transition">Contact</Link>
            <Link to="/register-hospital" className="hover:text-slate-300 transition">Hospital Registration</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
