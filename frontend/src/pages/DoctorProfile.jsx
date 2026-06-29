import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Star, MapPin, Building, BookOpen, Stethoscope, ChevronRight } from 'lucide-react';

export default function DoctorProfile() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(0.0);
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(true);

  // Review submission state
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDoctorProfile = async () => {
    try {
      const response = await axios.get(`/api/doctors/doctors/${slug}/`);
      setDoctor(response.data.doctor);
      setReviews(response.data.reviews || []);
      setAvgRating(response.data.avg_rating);
      setCanReview(response.data.can_review);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorProfile();
  }, [slug]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    try {
      const response = await axios.post(`/api/doctors/doctors/${slug}/`, {
        rating,
        review_text: reviewText
      });
      if (response.data.success) {
        setReviewText('');
        fetchDoctorProfile(); // Reload
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="text-center py-16 text-slate-555 text-slate-500 bg-slate-50 flex-1">
        <p className="font-bold text-lg text-slate-900 mb-2">Doctor Profile Not Found</p>
        <Link to="/" className="text-blue-600 font-semibold hover:underline">Go back home</Link>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-50 text-slate-800 py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Doctor Header Block */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 lg:p-8 flex flex-col md:flex-row items-center md:items-start justify-between gap-6 shadow-sm mb-8">
          <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-6 text-center md:text-left">
            {doctor.image ? (
              <img src={doctor.image} alt={doctor.name} className="h-32 w-32 rounded-3xl object-cover border border-slate-205 border-slate-200" />
            ) : (
              <div className="h-32 w-32 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center border border-slate-200 shrink-0">
                <Stethoscope className="h-12 w-12" />
              </div>
            )}
            <div className="space-y-2">
              <h1 className="text-3xl font-extrabold text-slate-900">Dr. {doctor.name}</h1>
              <p className="text-sm text-blue-600 font-bold tracking-wide uppercase">{doctor.specialist_detail?.name} specialist</p>
              
              <div className="flex items-center justify-center md:justify-start space-x-1 text-amber-500 text-sm">
                <Star className="h-4 w-4 fill-current text-amber-500" />
                <span className="font-bold">{avgRating.toFixed(1)}</span>
                <span className="text-slate-450 text-slate-400">({doctor.reviews_count} Reviews)</span>
              </div>

              <p className="text-xs text-slate-500 flex items-center justify-center md:justify-start space-x-1">
                <Building className="h-4 w-4 text-blue-600" />
                <span>{doctor.hospital_detail?.name} ({doctor.hospital_detail?.city})</span>
              </p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center shrink-0 w-full md:w-56 shadow-inner">
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Consultation Fee</p>
            <p className="text-2xl font-black text-slate-900 mt-1">₹{doctor.fees || 500}</p>
            
            <Link 
              to={`/book/${doctor.slug}`}
              className="mt-4 block w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-xs transition-all shadow-md shadow-blue-200"
            >
              Book Consultation
            </Link>
          </div>
        </div>

        {/* Doctor Details info */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4 flex items-center space-x-2 border-b border-slate-100 pb-2 text-slate-900">
                <BookOpen className="h-5 w-5 text-blue-600" />
                <span>Professional Biography & Qualifications</span>
              </h2>
              <div className="space-y-4 text-slate-600 text-sm leading-relaxed">
                <div>
                  <span className="font-bold text-slate-450 text-slate-400 block text-xs uppercase">Qualification</span>
                  <p className="mt-1 text-slate-800 font-semibold">{doctor.qualification}</p>
                </div>
                <div>
                  <span className="font-bold text-slate-450 text-slate-400 block text-xs uppercase">Clinical Experience</span>
                  <p className="mt-1 text-slate-800 font-semibold">{doctor.experience} Years in active consultancies</p>
                </div>
                {doctor.about && (
                  <div>
                    <span className="font-bold text-slate-450 text-slate-400 block text-xs uppercase">About Doctor</span>
                    <p className="mt-1 text-slate-600 leading-relaxed">{doctor.about}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Reviews Section */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4 flex items-center space-x-2 border-b border-slate-100 pb-2 text-slate-900">
                <Star className="h-5 w-5 text-amber-500" />
                <span>Patient Reviews & Feedback</span>
              </h2>

              {reviews.length === 0 ? (
                <p className="text-slate-450 text-slate-400 text-sm py-4">No reviews submitted yet for this medical consultant.</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-blue-600">@{rev.username}</span>
                        <div className="flex items-center text-amber-500 text-xs">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              className={`h-3 w-3 ${i < rev.rating ? 'fill-current' : 'text-slate-300'}`} 
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-slate-600">{rev.review_text}</p>
                      <span className="text-[10px] text-slate-400 block">{new Date(rev.created_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Submission / Booking card sidebar */}
          <div className="space-y-8">
            {canReview && (
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <h3 className="font-bold text-base mb-4 text-blue-600">Submit Patient Feedback</h3>
                {errorMsg && <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded border border-rose-100 mb-3">{errorMsg}</p>}
                
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Rating</label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(parseInt(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none text-slate-700"
                    >
                      <option value="5">5 Stars (Excellent)</option>
                      <option value="4">4 Stars (Good)</option>
                      <option value="3">3 Stars (Average)</option>
                      <option value="2">2 Stars (Poor)</option>
                      <option value="1">1 Star (Very Poor)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Detailed Feedback</label>
                    <textarea
                      required
                      placeholder="Share your consultation experience with this doctor..."
                      rows="4"
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs outline-none text-slate-700 resize-none focus:border-blue-500"
                    />
                  </div>
                  <button 
                    type="submit" 
                    disabled={submitting}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer shadow-md shadow-blue-100"
                  >
                    {submitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
              <h3 className="font-bold text-base mb-2 text-slate-900">Consulting Hours</h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">Availability is configured weekly. Direct consultation requires an active booking slot confirmation.</p>
              <div className="bg-slate-50 p-4 border border-slate-200 rounded-2xl">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Standard Slots Config</span>
                <span className="text-sm font-bold text-blue-600 block mt-1">{doctor.availability || 'Consulting Days Only'}</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
