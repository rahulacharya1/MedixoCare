import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Building2, 
  Stethoscope, 
  Users, 
  ShieldCheck, 
  Sparkles, 
  ArrowRight,
  Globe,
  Clock
} from 'lucide-react';

export default function About() {
  const [stats, setStats] = useState({
    hospitals_count: 3,
    doctors_count: 15,
    patients_count: 120,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get('/api/core/about/');
        if (res.data) {
          setStats({
            hospitals_count: res.data.hospitals_count || 3,
            doctors_count: res.data.doctors_count || 15,
            patients_count: res.data.patients_count || 120,
          });
        }
      } catch (err) {
        // Fallback default stats
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="flex-1 bg-slate-50 text-slate-800 font-sans selection:bg-blue-600/10">

      {/* Hero Section */}
      <section className="relative bg-slate-900 text-white py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="max-w-7xl mx-auto text-center relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-extrabold uppercase tracking-widest">
            <Sparkles className="w-4 h-4" /> About MedixoCare Platform
          </div>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight max-w-4xl mx-auto">
            Empowering Healthcare Networks with <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400">Intelligent SaaS</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto font-medium">
            MedixoCare is a next-generation multi-tenant hospital operating system. We streamline clinical workflows, patient scheduling, billing, and pharmacy operations in one unified workspace.
          </p>
        </div>
      </section>

      {/* Live Platform Stats */}
      <section className="max-w-7xl mx-auto px-4 -mt-10 relative z-20">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 bg-white border border-slate-200/80 rounded-3xl p-8 shadow-xl">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-200">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <div className="text-3xl font-black text-slate-900">{stats.hospitals_count}+</div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Hospitals & Clinics</div>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-200">
              <Stethoscope className="w-7 h-7" />
            </div>
            <div>
              <div className="text-3xl font-black text-slate-900">{stats.doctors_count}+</div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Verified Specialists</div>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-2xl bg-purple-50/50 border border-purple-100">
            <div className="w-14 h-14 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-lg shadow-purple-200">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <div className="text-3xl font-black text-slate-900">{stats.patients_count}+</div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Satisfied Patients</div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities */}
      <section className="max-w-7xl mx-auto px-4 py-20 space-y-12">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-black text-slate-900">
            Why Healthcare Leaders Choose MedixoCare
          </h2>
          <p className="text-sm text-slate-500 max-w-xl mx-auto">
            Architected for hospitals of all scales — from single specialty clinics to multi-city hospital networks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white border border-slate-200 p-8 rounded-3xl shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
              <Globe className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Custom Subdomain Alias</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every hospital receives a dedicated workspace URL (e.g. <code>apollo.medixocare.in</code>) with customized hospital branding, logos, and theme accents.
            </p>
          </div>

          <div className="bg-white border border-slate-200 p-8 rounded-3xl shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Role-Based Security</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Granular portal access for Hospital Admins, Doctors, Patients, Nurses, Pharmacists, and Accountants ensuring complete HIPAA data isolation.
            </p>
          </div>

          <div className="bg-white border border-slate-200 p-8 rounded-3xl shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">14-Day Free Trial</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Get instant self-registration for your medical center with zero upfront commitment. Full feature access from day one.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-16 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black">
            Ready to Transform Your Hospital Workspace?
          </h2>
          <p className="text-sm sm:text-base text-blue-100 max-w-xl mx-auto">
            Join hundreds of doctors and administrative staff who rely on MedixoCare daily.
          </p>
          <div className="pt-2">
            <Link
              to="/register-hospital"
              className="inline-flex items-center gap-2 bg-white text-blue-600 hover:bg-slate-100 font-extrabold px-8 py-4 rounded-2xl text-base shadow-xl transition-all hover:scale-105"
            >
              <span>Start 14-Day Free Trial</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
