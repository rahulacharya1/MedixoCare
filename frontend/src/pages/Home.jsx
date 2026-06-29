import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Stethoscope, Building, ArrowRight } from 'lucide-react';

export default function Home() {
  const [specialists, setSpecialists] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [loading, setLoading] = useState(true);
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
      window.location.reload(); // Reload context for other dashboard pages
    } catch (e) {
      console.error(e);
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
    <div className="bg-[#f8fafc] min-h-screen font-sans">
      
      {/* Hero Section */}
      <div className="relative bg-white pt-16 pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center lg:text-left lg:w-3/5">
            <h1 className="text-4xl md:text-6xl font-black text-slate-900 leading-[1.1] mb-6">
              Professional Care <br />
              <span className="text-blue-600">Tailored to You.</span>
            </h1>
            <p className="text-lg text-slate-500 mb-8 max-w-lg">
              Access world-class healthcare with our top-rated medical specialists. Quality care is just a click away.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link 
                to="/search" 
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-2xl transition shadow-lg shadow-blue-200 text-center active:scale-95"
              >
                Find & Book Doctors
              </Link>
              <a 
                href="#departments" 
                className="border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold py-4 px-8 rounded-2xl transition text-center active:scale-95"
              >
                Browse Specialties
              </a>
            </div>
          </div>
        </div>
        <div className="hidden lg:block absolute top-0 right-0 w-1/2 h-full">
          <img 
            src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80"
            className="w-full h-full object-cover opacity-20 lg:opacity-100 mask-linear-gradient" 
            alt="Hospital"
          />
        </div>
      </div>

      {/* Select Hospital Section */}
      <section className="max-w-7xl mx-auto px-6 py-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h3 className="text-lg font-bold text-slate-800">Select Hospital</h3>
            <p className="text-sm text-slate-500">
              Current: <span className="font-bold text-blue-600">{selectedHospital?.name || "Not selected"}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {hospitals.map((hospital) => (
              <button
                key={hospital.id}
                onClick={() => handleHospitalSelect(hospital.slug)}
                className={`px-4 py-2 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                  selectedHospital && selectedHospital.id === hospital.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {hospital.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Departments Section */}
      <section id="departments" className="max-w-7xl mx-auto px-6 mt-2 relative z-20">
        <div className="flex items-center justify-between mb-10">
          <h2 className="text-2xl font-bold text-slate-800">Choose a Department</h2>
          <span className="h-[2px] flex-1 bg-slate-200 mx-6 hidden md:block"></span>
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <div className="w-3 h-3 rounded-full bg-blue-200"></div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {specialists.map((sp) => (
            <Link 
              key={sp.id} 
              to={`/specialist/${sp.id}`} 
              className="group"
            >
              <div className="relative bg-white rounded-[32px] overflow-hidden shadow-sm hover:shadow-2xl hover:-translate-y-3 transition-all duration-500 border border-slate-100">
                <div className="h-56 relative overflow-hidden bg-gradient-to-br from-blue-400 to-indigo-600">
                  {sp.icon ? (
                    <img 
                      src={sp.icon} 
                      alt={sp.name} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-5xl opacity-40">🏥</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  
                  <div className="absolute top-4 left-4">
                    <span className="bg-white/90 backdrop-blur-md text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full text-blue-600 shadow-sm">
                      24/7 Service
                    </span>
                  </div>
                </div>

                <div className="p-6 text-center">
                  <h3 className="text-xl font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                    {sp.name}
                  </h3>
                  <p className="text-sm text-slate-400 mt-2 mb-4">Certified Clinical Experts</p>

                  <div className="inline-flex items-center justify-center w-full py-3 px-4 bg-blue-50 text-blue-700 rounded-2xl font-bold text-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <span>View Doctors</span>
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

    </div>
  );
}
