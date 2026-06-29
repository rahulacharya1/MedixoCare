import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Search, Building, Star, Stethoscope, ArrowRight, User } from 'lucide-react';

export default function DoctorSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const qParam = searchParams.get('q') || '';
  const specParam = searchParams.get('specialist') || '';
  const hospParam = searchParams.get('hospital') || '';

  const [q, setQ] = useState(qParam);
  const [selectedSpecialist, setSelectedSpecialist] = useState(specParam);
  const [selectedHospital, setSelectedHospital] = useState(hospParam);

  const fetchSearchResults = async () => {
    setLoading(true);
    try {
      const url = `/api/doctors/doctors/?q=${qParam}&specialist=${specParam}&hospital=${hospParam}`;
      const response = await axios.get(url);
      
      const data = response.data;
      if (data.results) {
        setDoctors(data.results.doctors || []);
        setSpecialists(data.results.specialists || []);
        setHospitals(data.results.hospitals || []);
      } else {
        setDoctors(data.doctors || []);
        setSpecialists(data.specialists || []);
        setHospitals(data.hospitals || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSearchResults();
  }, [searchParams]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    const params = {};
    if (q.trim()) params.q = q;
    if (selectedSpecialist) params.specialist = selectedSpecialist;
    if (selectedHospital) params.hospital = selectedHospital;
    setSearchParams(params);
  };

  return (
    <div className="flex-1 bg-slate-50 text-slate-800 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="border-b border-slate-200 pb-6 mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 flex items-center space-x-2">
              <Stethoscope className="text-blue-600" />
              <span>Search Medical Consultants</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">Filter list of medical doctors by keywords, specialization branch or center</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Filters Sidebar */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm h-fit">
            <h3 className="font-bold text-slate-900 text-base mb-4">Search Filters</h3>
            
            <form onSubmit={handleFilterSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Keyword Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Doctor name..."
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-3 text-xs outline-none focus:border-blue-500 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Specialization</label>
                <select
                  value={selectedSpecialist}
                  onChange={(e) => setSelectedSpecialist(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-700"
                >
                  <option value="">All Specializations</option>
                  {specialists.map(spec => (
                    <option key={spec.id} value={spec.id}>{spec.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Hospital Branch</label>
                <select
                  value={selectedHospital}
                  onChange={(e) => setSelectedHospital(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-700"
                >
                  <option value="">All Hospital Centers</option>
                  {hospitals.map(hosp => (
                    <option key={hosp.id} value={hosp.id}>{hosp.name} ({hosp.city || 'Center'})</option>
                  ))}
                </select>
              </div>

              <button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer shadow-md shadow-blue-200"
              >
                Apply Filters
              </button>
            </form>
          </div>

          {/* Doctors list Results */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="flex items-center justify-center min-h-[40vh]">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
              </div>
            ) : doctors.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-500">
                <Search className="h-10 w-10 mx-auto text-slate-400 mb-3" />
                <p className="font-bold text-slate-800 mb-1">No Doctors Match Filters</p>
                <p className="text-xs">Adjust your search parameters, choose a different specialty or hospital branch.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {doctors.map((doc) => (
                  <div key={doc.id} className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col justify-between hover:border-slate-350 transition-all duration-305 hover:border-slate-300 transition-all">
                    <div className="flex space-x-4">
                      {doc.image ? (
                        <img src={doc.image} alt={doc.name} className="h-16 w-16 rounded-2xl object-cover border border-slate-205 border-slate-200 shrink-0" />
                      ) : (
                        <div className="h-16 w-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-slate-200 shrink-0">
                          <User className="h-8 w-8" />
                        </div>
                      )}
                      <div className="space-y-1.5 overflow-hidden">
                        <h3 className="font-bold text-base text-slate-900 hover:text-blue-600 transition-colors truncate">
                          <Link to={`/doctors/${doc.slug}`}>Dr. {doc.name}</Link>
                        </h3>
                        <p className="text-[10px] text-blue-600 font-bold tracking-wide uppercase">{doc.specialist_detail?.name}</p>
                        <p className="text-xs text-slate-600 font-semibold">{doc.qualification}</p>
                        <div className="flex items-center space-x-1 text-xs text-amber-500 font-bold">
                          <Star className="h-3.5 w-3.5 fill-current text-amber-500" />
                          <span>{doc.average_rating.toFixed(1)}</span>
                          <span className="text-slate-400 font-medium">({doc.reviews_count} reviews)</span>
                        </div>
                        <p className="text-xs text-slate-500 flex items-center space-x-1 mt-1 truncate">
                          <Building className="h-3.5 w-3.5 text-blue-600" />
                          <span>{doc.hospital_detail?.name}</span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[9px] text-slate-400 block uppercase font-bold">Fees</span>
                        <span className="font-bold text-slate-900 text-sm">₹{doc.fees || 500}</span>
                      </div>
                      <div className="flex space-x-2">
                        <Link 
                          to={`/doctors/${doc.slug}`}
                          className="bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 px-3.5 py-2 rounded-xl font-bold transition-all"
                        >
                          Profile
                        </Link>
                        <Link 
                          to={`/book/${doc.slug}`}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl font-bold transition-all shadow-md shadow-blue-200 flex items-center space-x-1"
                        >
                          <span>Book Slot</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
