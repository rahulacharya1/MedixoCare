import React, { useState } from 'react';
import { Receipt, CreditCard, DollarSign, TrendingUp, Search, Download, CheckCircle2, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';

export default function BillingDashboard() {
  const { user } = useAuth();
  const { tenant } = useTenant();

  const [invoices] = useState([
    { id: 'INV-2026-001', patient: 'John Doe', amount: '$450.00', category: 'Consultation & Lab', status: 'Paid', date: '2026-08-11' },
    { id: 'INV-2026-002', patient: 'Robert Chen', amount: '$1,850.00', category: 'ICU Stay & Pharmacy', status: 'Pending Insurance', date: '2026-08-10' },
    { id: 'INV-2026-003', patient: 'Maria Garcia', amount: '$320.00', category: 'Outpatient Procedure', status: 'Paid', date: '2026-08-09' },
  ]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Top Header */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-tr from-cyan-600 to-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-200">
              <Receipt className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900">Hospital Billing & Accounts</h1>
                <span className="bg-cyan-50 text-cyan-600 border border-cyan-200 text-xs font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                  ACCOUNTANT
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
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Revenue This Month</div>
              <div className="text-xl font-black text-slate-900">$48,250.00</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-cyan-50 text-cyan-600 rounded-xl flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Invoices Issued</div>
              <div className="text-xl font-black text-slate-900">142 Total</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Pending Claims</div>
              <div className="text-xl font-black text-slate-900">$9,400.00</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">Growth Rate</div>
              <div className="text-xl font-black text-blue-600">+14.2% YoY</div>
            </div>
          </div>
        </div>

        {/* Invoice List */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Hospital Patient Invoices</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search invoice number..."
                className="bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {invoices.map((inv) => (
              <div key={inv.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-cyan-50 text-cyan-600 font-bold flex items-center justify-center">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <span className="font-mono text-cyan-600">{inv.id}</span>
                      <span>• Patient: {inv.patient}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Category: {inv.category} • Date: {inv.date}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-base font-black text-slate-900">{inv.amount}</div>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {inv.status}
                    </span>
                  </div>

                  <button className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs p-2 rounded-xl transition cursor-pointer" title="Download PDF Invoice">
                    <Download className="w-4 h-4" />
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
