import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Stethoscope, 
  Building2, 
  ArrowRight, 
  Sparkles, 
  ShieldCheck, 
  Search, 
  HeartPulse, 
  Clock, 
  Users, 
  CheckCircle2, 
  Globe, 
  Award,
  Calendar
} from 'lucide-react';

export default function Home() {
  const [specialists, setSpecialists] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const response = await axios.get('/api/core/home/');
        setSpecialists(response.data.specialists || []);
        setHospitals(response.data.hospitals || []);
        setSelectedHospital(response.data.current_hospital);
      } catch (error) {
        console.error("Error fetching home data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchHomeData();
  }, []);

  const handleHospitalSelect = async (slug) => {
    try {
      const response = await axios.get(`/api/hospitals/select/${slug}/`);
      setSelectedHospital(response.data.hospital);
      window.location.reload(); // Reload context for active tenant
    } catch (e) {
      console.error(e);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate('/search');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh] bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest animate-pulse">Loading MedixoCare Platform...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen font-sans selection:bg-blue-600/10">
      
      {/* Hero Section */}
      <section className="relative bg-slate-900 text-white pt-20 pb-32 overflow-hidden">
        {/* Background Grid Pattern & Radial Glow */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:24px_24px]"></div>
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-blue-600/20 blur-[140px] rounded-full pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Content Column */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-extrabold uppercase tracking-widest">
                <Sparkles className="w-4 h-4 text-blue-400" />
                <span>Next-Gen Hospital EMR & Multi-Tenant Operating System</span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.1]">
                Intelligent Healthcare <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400">
                  Tailored to Every Hospital.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-xl mx-auto lg:mx-0 font-medium leading-relaxed">
                Connect patients, doctors, nurses, pharmacists, and billing accountants in one secure cloud workspace. Experience custom subdomains, digital EMR prescriptions, and instant online bookings.
              </p>

              {/* Quick Search Floating Bar */}
              <form onSubmit={handleSearchSubmit} className="max-w-xl mx-auto lg:mx-0 bg-slate-800/90 border border-slate-700/80 p-2 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col sm:flex-row gap-2">
                <div className="flex-1 flex items-center gap-3 px-3 py-2">
                  <Search className="w-5 h-5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Search doctor name, specialty, or condition..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500 font-medium"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold px-6 py-3 rounded-xl text-sm transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <span>Search</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Trust Badges */}
              <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-400 font-semibold">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>HIPAA Compliant</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <span>24/7 Digital Consultation</span>
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  <span>Subdomain Isolation</span>
                </div>
              </div>

            </div>

            {/* Right Card Illustration / Stats Card Column */}
            <div className="lg:col-span-5 relative">
              <div className="relative bg-slate-800/80 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-6 backdrop-blur-md">
                
                <div className="flex items-center justify-between border-b border-slate-700 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg font-black text-xl">
                      {selectedHospital?.name ? selectedHospital.name.charAt(0) : 'M'}
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base leading-tight">
                        {selectedHospital?.name || 'Apollo Super Speciality'}
                      </h3>
                      <p className="text-xs text-cyan-400 font-mono flex items-center gap-1 mt-0.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        {selectedHospital?.subdomain || 'apollo'}.medixocare.in
                      </p>
                    </div>
                  </div>
                  <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full">
                    Active Workspace
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-900/80 border border-slate-700/60 p-4 rounded-2xl space-y-1">
                    <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Top Doctors</div>
                    <div className="text-2xl font-black text-white">15+ Specialists</div>
                    <div className="text-[10px] text-blue-400 font-semibold">Available for booking</div>
                  </div>

                  <div className="bg-slate-900/80 border border-slate-700/60 p-4 rounded-2xl space-y-1">
                    <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Hospital Branches</div>
                    <div className="text-2xl font-black text-white">3 Subdomains</div>
                    <div className="text-[10px] text-emerald-400 font-semibold">Multi-tenant ready</div>
                  </div>
                </div>

                <div className="pt-2">
                  <Link
                    to="/register-hospital"
                    className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-extrabold py-3.5 rounded-xl text-xs shadow-xl flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Register Hospital (14-Day Free Trial)</span>
                  </Link>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Select Active Hospital Network Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              <h3 className="text-base font-extrabold text-slate-900">Switch Active Hospital Workspace</h3>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Current: <strong className="text-blue-600 font-extrabold">{selectedHospital?.name || "Apollo Super Speciality"}</strong>
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {hospitals.map((hospital) => {
              const isSelected = selectedHospital && selectedHospital.id === hospital.id;
              return (
                <button
                  key={hospital.id}
                  onClick={() => handleHospitalSelect(hospital.slug)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20 scale-[1.02]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : 'bg-blue-500'}`}></span>
                  <span>{hospital.name}</span>
                  <span className={`font-mono text-[10px] ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                    ({hospital.slug}.medixocare.in)
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Departments & Specialties Section */}
      <section id="departments" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-12">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-200 text-xs font-extrabold uppercase tracking-widest">
            <Stethoscope className="w-3.5 h-3.5" /> Specialist Departments
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Comprehensive Clinical Specialties
          </h2>
          <p className="text-sm text-slate-500 max-w-xl mx-auto">
            Book appointments with board-certified medical specialists across all clinical disciplines.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {specialists.map((sp) => (
            <Link 
              key={sp.id} 
              to={`/search?specialist=${sp.id}`} 
              className="group"
            >
              <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between h-full">
                
                <div className="h-48 relative overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-600">
                  {sp.icon ? (
                    <img 
                      src={sp.icon} 
                      alt={sp.name} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Stethoscope className="w-16 h-16 text-white/40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent opacity-60"></div>
                  
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                    <span className="text-xs font-black uppercase tracking-wider bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-lg">
                      24/7 Consultation
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {sp.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 font-medium">Certified Clinical Experts</p>
                  </div>

                  <div className="pt-2">
                    <div className="inline-flex items-center justify-between w-full py-3 px-4 bg-blue-50 text-blue-700 rounded-2xl font-extrabold text-xs group-hover:bg-blue-600 group-hover:text-white transition-all">
                      <span>Browse Doctors</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>

              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Platform Capabilities Showcase Section */}
      <section className="bg-slate-900 text-white py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="max-w-7xl mx-auto space-y-12 relative z-10">
          
          <div className="text-center space-y-3">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
              Architected for Enterprise Healthcare Operating Systems
            </h2>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              Everything your hospital needs — from patient check-in to digital pharmacy fulfillment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-800/80 border border-slate-700 p-8 rounded-3xl space-y-4 shadow-xl">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
                <Globe className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">Custom Subdomain Branding</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Dedicated workspace URL (e.g. <code>apollo.medixocare.in</code>) with custom logos, theme accent colors, and isolated tenant databases.
              </p>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 p-8 rounded-3xl space-y-4 shadow-xl">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">Multi-Role Portals</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Dedicated dashboards for Hospital Admins, Doctors, Patients, Nurses, Pharmacists, and Accountants ensuring role-based HIPAA security.
              </p>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 p-8 rounded-3xl space-y-4 shadow-xl">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">14-Day Free Self-Registration</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Instant self-registration workflow for medical centers with zero upfront commitment. Full feature access from day one.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 text-white py-16 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black">
            Ready to Upgrade Your Hospital Workspace?
          </h2>
          <p className="text-sm sm:text-base text-blue-100 max-w-xl mx-auto">
            Join hundreds of clinical experts and administrative staff who manage daily patient consultations with MedixoCare.
          </p>
          <div className="pt-2">
            <Link
              to="/register-hospital"
              className="inline-flex items-center gap-2 bg-white text-blue-600 hover:bg-slate-100 font-extrabold px-8 py-4 rounded-2xl text-base shadow-2xl transition-all hover:scale-105"
            >
              <Sparkles className="w-5 h-5 text-blue-600" />
              <span>Start 14-Day Free Trial</span>
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
