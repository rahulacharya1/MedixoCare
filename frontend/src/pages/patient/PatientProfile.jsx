import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { User, Heart, Check, AlertCircle } from 'lucide-react';

export default function PatientProfile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Profile fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [address, setAddress] = useState('');
  const [profilePic, setProfilePic] = useState(null);
  const [profilePicPreview, setProfilePicPreview] = useState('');

  // Medical History fields
  const [bloodGroup, setBloodGroup] = useState('');
  const [allergies, setAllergies] = useState('');
  const [conditions, setConditions] = useState('');
  const [surgeries, setSurgeries] = useState('');
  const [medications, setMedications] = useState('');
  const [familyHistory, setFamilyHistory] = useState('');

  const fetchProfile = async () => {
    try {
      const response = await axios.get('/api/users/profile/');
      const data = response.data;
      setFullName(data.full_name || '');
      setEmail(data.email || '');
      setPhone(data.phone || '');
      setAge(data.age || '');
      setDob(data.date_of_birth || '');
      setGender(data.gender || '');
      setAddress(data.address || '');
      setProfilePicPreview(data.profile_pic || '');

      if (data.medical_history) {
        const mh = data.medical_history;
        setBloodGroup(mh.blood_group || '');
        setAllergies(mh.allergies || '');
        setConditions(mh.medical_conditions || '');
        setSurgeries(mh.past_surgeries || '');
        setMedications(mh.current_medications || '');
        setFamilyHistory(mh.family_history || '');
      }
    } catch (e) {
      console.error(e);
      setErrorMsg("Failed to load profile details.");
    } fontinally: {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handlePicChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePic(file);
      setProfilePicPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('full_name', fullName);
    formData.append('phone', phone);
    if (age) formData.append('age', age);
    if (dob) formData.append('date_of_birth', dob);
    formData.append('gender', gender);
    formData.append('address', address);
    if (profilePic) {
      formData.append('profile_pic', profilePic);
    }

    formData.append('medical_history.blood_group', bloodGroup);
    formData.append('medical_history.allergies', allergies);
    formData.append('medical_history.medical_conditions', conditions);
    formData.append('medical_history.past_surgeries', surgeries);
    formData.append('medical_history.current_medications', medications);
    formData.append('medical_history.family_history', familyHistory);

    try {
      const response = await axios.put('/api/users/profile/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data.success) {
        setMsg("Profile and medical history updated successfully.");
        fetchProfile();
      }
    } catch (err) {
      const data = err.response?.data;
      const errorText = data?.phone?.[0] || data?.age?.[0] || data?.gender?.[0] || data?.non_field_errors?.[0] || "Failed to update profile details.";
      setErrorMsg(errorText);
    } finally {
      setSaving(false);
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
    <div className="flex-1 bg-slate-50 text-slate-800 py-12">
      <div className="max-w-4xl mx-auto px-4">
        
        {msg && (
          <div className="bg-teal-50 border border-teal-200 text-teal-700 p-4 rounded-xl flex items-center space-x-2 text-sm mb-6">
            <Check className="h-4 w-4 shrink-0" />
            <span>{msg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl flex items-center space-x-2 text-sm mb-6">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Section 1: Demographics */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-bold border-b border-slate-100 pb-3 mb-6 flex items-center space-x-2 text-slate-900">
              <User className="h-5 w-5 text-blue-600" />
              <span>Personal Demographics Profile</span>
            </h2>

            <div className="flex flex-col md:flex-row gap-6">
              
              <div className="flex flex-col items-center shrink-0 space-y-3">
                {profilePicPreview ? (
                  <img src={profilePicPreview} alt="Profile" className="h-24 w-24 rounded-full object-cover border-2 border-blue-100" />
                ) : (
                  <div className="h-24 w-24 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center border border-slate-200">
                    <User className="h-12 w-12" />
                  </div>
                )}
                <label className="bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer">
                  <span>Upload Picture</span>
                  <input type="file" onChange={handlePicChange} className="hidden" />
                </label>
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Full Name</label>
                  <input 
                    type="text" 
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Email Address</label>
                  <input 
                    type="email" 
                    disabled
                    value={email}
                    className="w-full bg-slate-100 border border-slate-200 text-slate-400 rounded-xl p-2.5 text-xs cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Phone Number</label>
                  <input 
                    type="text" 
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Date of Birth</label>
                  <input 
                    type="date" 
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Age</label>
                  <input 
                    type="number" 
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Gender</label>
                  <select
                    required
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Residential Address</label>
                  <textarea 
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows="2"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800 resize-none"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* Section 2: Medical History */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-bold border-b border-slate-100 pb-3 mb-6 flex items-center space-x-2 text-slate-900">
              <Heart className="h-5 w-5 text-rose-500 animate-pulse" />
              <span>Patient Medical History Records</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Blood Group</label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800"
                >
                  <option value="">Choose Blood Group</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Allergies (if any)</label>
                <input 
                  type="text" 
                  placeholder="e.g. Penicillin, Pollen..."
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Active Medical Conditions</label>
                <textarea 
                  placeholder="List chronic issues like Asthma, Diabetes..."
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                  rows="2"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800 resize-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Past Surgeries</label>
                <textarea 
                  placeholder="List previous operations..."
                  value={surgeries}
                  onChange={(e) => setSurgeries(e.target.value)}
                  rows="2"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800 resize-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Current Medications</label>
                <textarea 
                  placeholder="List regular drugs..."
                  value={medications}
                  onChange={(e) => setMedications(e.target.value)}
                  rows="2"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800 resize-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Relevant Family Medical History</label>
                <textarea 
                  placeholder="Note hereditary lines..."
                  value={familyHistory}
                  onChange={(e) => setFamilyHistory(e.target.value)}
                  rows="2"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 text-slate-800 resize-none"
                />
              </div>
            </div>
          </div>

          <div className="flex space-x-3">
            <button 
              type="submit" 
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold px-6 py-3.5 rounded-xl text-sm transition-all cursor-pointer shadow-lg shadow-blue-200"
            >
              {saving ? 'Saving Profile...' : 'Save Demographics & Health Profile'}
            </button>
            <Link to="/dashboard" className="bg-slate-100 hover:bg-slate-200 px-6 py-3.5 rounded-xl text-sm transition-all border border-slate-200 text-slate-700 font-bold">
              Go to Dashboard
            </Link>
          </div>

        </form>

      </div>
    </div>
  );
}
