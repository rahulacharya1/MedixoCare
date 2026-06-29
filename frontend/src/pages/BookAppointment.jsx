import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Calendar, Clock, User, Phone, Mail, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function BookAppointment() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);

  // Form inputs
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [message, setMessage] = useState('');

  // Slots lookup state
  const [availableSlots, setAvailableSlots] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Load Razorpay Script dynamically
  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const docRes = await axios.get(`/api/doctors/doctors/${slug}/`);
        setDoctor(docRes.data.doctor);

        const patRes = await axios.get('/api/users/profile/');
        setName(patRes.data.full_name || '');
        setEmail(patRes.data.email || '');
        setPhone(patRes.data.phone || '');
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [slug]);

  const handleDateChange = async (selectedDate) => {
    setDate(selectedDate);
    setTime('');
    if (!doctor || !selectedDate) return;
    setLoadingSlots(true);
    try {
      const response = await axios.get(`/api/appointments/booked-slots/?doctor_id=${doctor.id}&date=${selectedDate}`);
      setAvailableSlots(response.data.available_slots || []);
      setBookedSlots(response.data.booked_slots || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!date || !time) {
      setErrorMsg("Please select a date and an available time slot.");
      return;
    }
    setBookingLoading(true);

    try {
      const response = await axios.post(`/api/appointments/book/${slug}/`, {
        name,
        email,
        phone,
        date,
        time,
        message
      });

      const { pay_required, order_id, amount, razorpay_key, appointment_id } = response.data;

      if (!pay_required) {
        navigate('/dashboard');
        return;
      }

      const res = await loadRazorpay();
      if (!res) {
        setErrorMsg("Failed to load payment checkout SDK. Please verify internet access.");
        setBookingLoading(false);
        return;
      }

      const options = {
        key: razorpay_key,
        amount: amount,
        currency: "INR",
        name: "MedixoCare",
        description: `Consultation Booking Dr. ${doctor.name}`,
        order_id: order_id,
        handler: async function (paymentResponse) {
          try {
            const verifyRes = await axios.post('/api/payments/payment/verify/', {
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_signature: paymentResponse.razorpay_signature,
              doctor_id: doctor.id,
              appointment_id: appointment_id
            });
            if (verifyRes.data.success) {
              navigate('/dashboard');
            }
          } catch (verifyErr) {
            setErrorMsg("Payment signature verification failed. Please contact help desk support.");
          }
        },
        prefill: {
          name: name,
          email: email,
          contact: phone,
        },
        theme: {
          color: "#2563eb", // Blue-600 theme color
        },
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();

    } catch (err) {
      setErrorMsg(err.response?.data?.detail || "Appointment booking failed. Please verify input fields.");
    } finally {
      setBookingLoading(false);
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
      <div className="text-center py-16 text-slate-450 bg-slate-50 flex-1">
        <p className="font-bold text-lg text-slate-900 mb-2">Doctor Profile Not Found</p>
        <Link to="/" className="text-blue-600 font-semibold hover:underline">Go back home</Link>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-50 text-slate-800 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 lg:p-8 shadow-sm">
          
          <div className="border-b border-slate-200 pb-4 mb-6">
            <h1 className="text-2xl font-black text-slate-900 flex items-center space-x-2">
              <Calendar className="text-blue-600" />
              <span>Schedule clinic appointment</span>
            </h1>
            <p className="text-xs text-slate-555 text-slate-500 mt-1">Book consultation slot with Dr. {doctor.name} ({doctor.specialist_detail?.name})</p>
          </div>

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl flex items-center space-x-2 text-sm mb-6">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleBookingSubmit} className="space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-xs outline-none focus:border-blue-500 text-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-xs outline-none focus:border-blue-500 text-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-xs outline-none focus:border-blue-500 text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Select Consultation Date</label>
                <input 
                  type="date" 
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={date}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-xs outline-none focus:border-blue-500 text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Symptom Note / Message (Optional)</label>
                <textarea
                  placeholder="Describe details like symptoms, chronic duration, etc."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows="2"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-blue-500 text-slate-800 resize-none"
                />
              </div>
            </div>

            {date && (
              <div className="border-t border-slate-200 pt-6">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center space-x-1.5">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <span>Choose Available Time Slot</span>
                </label>
                
                {loadingSlots ? (
                  <p className="text-xs text-slate-400 animate-pulse">Loading daily slots schedule...</p>
                ) : availableSlots.length === 0 ? (
                  <p className="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-100 max-w-sm">No slots available for this doctor on the selected date.</p>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {availableSlots.map((slot) => {
                      const isBooked = bookedSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked}
                          onClick={() => setTime(slot)}
                          className={`py-2 px-3 rounded-xl text-xs font-bold text-center border transition-all cursor-pointer ${
                            isBooked ? 'bg-slate-100 border-slate-100 text-slate-400 line-through opacity-50' :
                            time === slot ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-200' :
                            'bg-white border-slate-200 text-slate-700 hover:border-blue-500'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center space-x-1.5 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <span>Secure SSL Checkout - Pay via Card, UPI, Netbanking</span>
              </div>

              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Payable Consultation Fees</span>
                  <span className="text-lg font-black text-slate-900">₹{doctor.fees || 500}</span>
                </div>
                <button
                  type="submit"
                  disabled={bookingLoading || !time}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold px-6 py-3.5 rounded-xl text-sm transition-all shadow-lg shadow-blue-200 cursor-pointer"
                >
                  {bookingLoading ? 'Initiating Gate...' : 'Pay & Book Appointment'}
                </button>
              </div>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
