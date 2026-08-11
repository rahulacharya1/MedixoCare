import React, { useState } from 'react';
import { Pill, Package, CheckCircle2, AlertTriangle, Search, FileText, ShoppingCart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';

export default function PharmacyDashboard() {
  const { user } = useAuth();
  const { tenant } = useTenant();

  const [prescriptions] = useState([
    { id: 'RX-9081', patient: 'John Doe', doctor: 'Dr. Sarah Smith', items: 'Amoxicillin 500mg, Paracetamol 650mg', status: 'Pending Fulfillment' },
    { id: 'RX-9082', patient: 'Eleanor Vance', doctor: 'Dr. Michael Chang', items: 'Metformin 500mg, Atorvastatin 20mg', status: 'Dispensed' },
    { id: 'RX-9083', patient: 'Robert Chen', doctor: 'Dr. Sarah Smith', items: 'IV Ceftriaxone 1g, Saline Solution', status: 'In Progress' },
  ]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Top Header */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-tr from-amber-500 to-orange-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-amber-200">
              <Pill className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900">Hospital Pharmacy Portal</h1>
                <span className="bg-amber-50 text-amber-600 border border-amber-200 text-xs font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                  PHARMACIST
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
            <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Prescriptions Queue</div>
              <div className="text-xl font-black text-slate-900">18 Pending</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Dispensed Today</div>
              <div className="text-xl font-black text-slate-900">64 Orders</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Active Medicines</div>
              <div className="text-xl font-black text-slate-900">1,240 SKUs</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Low Stock Alerts</div>
              <div className="text-xl font-black text-rose-600">3 Items Low</div>
            </div>
          </div>
        </div>

        {/* Prescription Queue List */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Doctor Prescription Fulfillment</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search prescription RX ID..."
                className="bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {prescriptions.map((rx) => (
              <div key={rx.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 font-bold flex items-center justify-center">
                    <Pill className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <span className="font-mono text-amber-600">{rx.id}</span>
                      <span>• Patient: {rx.patient}</span>
                      <span className="text-xs text-slate-400">({rx.doctor})</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Medications: <strong>{rx.items}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                    rx.status === 'Dispensed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {rx.status}
                  </span>
                  <button className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-1.5">
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Dispense Meds</span>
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
