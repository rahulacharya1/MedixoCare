import React, { useState } from 'react';
import { HeartPulse, UserCheck, Activity, AlertCircle, Clock, CheckCircle, Search, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';

export default function NurseDashboard() {
  const { user } = useAuth();
  const { tenant } = useTenant();

  const [patients] = useState([
    { id: 1, name: 'Eleanor Vance', room: 'Ward 302-A', status: 'Stable', vitals: 'BP: 120/80, HR: 72 bpm', nextMed: 'Paracetamol 500mg at 18:00' },
    { id: 2, name: 'Robert Chen', room: 'ICU 104-B', status: 'Critical', vitals: 'BP: 145/95, HR: 98 bpm', nextMed: 'IV Antibiotic at 17:30' },
    { id: 3, name: 'Maria Garcia', room: 'Ward 205-C', status: 'Recovering', vitals: 'BP: 118/76, HR: 68 bpm', nextMed: 'Insulin 10 Units at 19:00' },
  ]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Top Header */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-tr from-rose-500 to-pink-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-rose-200">
              <HeartPulse className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900">Nurse Care Portal</h1>
                <span className="bg-rose-50 text-rose-600 border border-rose-200 text-xs font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                  NURSE
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Logged in as <strong className="text-slate-800">{user?.username}</strong> • Workspace: <strong>{tenant?.name || 'Apollo Hospital'}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Assigned Patients</div>
              <div className="text-xl font-black text-slate-900">12 Active</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Vitals Logged</div>
              <div className="text-xl font-black text-slate-900">28 Recorded Today</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Pending Meds</div>
              <div className="text-xl font-black text-slate-900">4 Doses</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Urgent Alerts</div>
              <div className="text-xl font-black text-rose-600">1 Critical Care</div>
            </div>
          </div>
        </div>

        {/* Patient Care List */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Patient Ward Care & Medication Queue</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search room or patient..."
                className="bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {patients.map((p) => (
              <div key={p.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 font-bold flex items-center justify-center">
                    {p.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <span>{p.name}</span>
                      <span className="text-xs font-mono font-normal text-slate-500">({p.room})</span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        p.status === 'Critical' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {p.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 font-mono">
                      Vitals: <strong>{p.vitals}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs font-bold text-slate-700">Next Scheduled Dose:</div>
                    <div className="text-xs text-slate-500 font-mono">{p.nextMed}</div>
                  </div>
                  <button className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Administer</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
