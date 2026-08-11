import React, { useState } from 'react';
import { useTenant } from '../context/TenantContext';
import { Building2, ChevronDown, Check, Sparkles } from 'lucide-react';

const PRESET_HOSPITALS = [
  { subdomain: 'apollo', name: 'Apollo Super Speciality', badge: 'Primary' },
  { subdomain: 'cityclinic', name: 'City Care Clinic', badge: 'Clinic' },
  { subdomain: 'metrocare', name: 'Metro General Hospital', badge: 'Metro' },
];

export default function SubdomainSwitcher() {
  const { subdomain, tenant, switchSubdomain } = useTenant();
  const [isOpen, setIsOpen] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const handleSelect = (sub) => {
    switchSubdomain(sub);
    setIsOpen(false);
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (customInput.trim()) {
      switchSubdomain(customInput);
      setCustomInput('');
      setIsOpen(false);
    }
  };

  return (
    <div className="relative inline-block text-left z-40">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-900 text-slate-100 hover:bg-slate-800 rounded-full text-xs font-bold transition-all shadow-md border border-slate-700 cursor-pointer"
        title="Switch Subdomain / Tenant"
      >
        <Building2 className="w-3.5 h-3.5 text-blue-400" />
        <span className="truncate max-w-[130px]">
          {tenant?.name ? tenant.name.split(' ')[0] : 'Tenant'}: <span className="text-cyan-400 font-mono font-bold">{subdomain}.medixocare.in</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 space-y-3 animate-fade-in z-50">
          <div className="flex items-center justify-between px-2 pt-1">
            <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Select Hospital Alias</span>
            <span className="text-[10px] bg-blue-50 text-blue-600 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Subdomain
            </span>
          </div>

          <div className="space-y-1">
            {PRESET_HOSPITALS.map((h) => {
              const isCurrent = subdomain === h.subdomain;
              return (
                <button
                  key={h.subdomain}
                  onClick={() => handleSelect(h.subdomain)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-600 text-white font-bold shadow-md'
                      : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex flex-col text-left">
                    <span className="font-bold">{h.name}</span>
                    <span className={`text-[10px] font-mono ${isCurrent ? 'text-blue-100' : 'text-slate-400'}`}>
                      {h.subdomain}.medixocare.in
                    </span>
                  </div>
                  {isCurrent && <Check className="w-4 h-4 text-white shrink-0" />}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleCustomSubmit} className="pt-2 border-t border-slate-100">
            <label className="block text-[10px] font-bold text-slate-500 mb-1">Custom Subdomain</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="e.g. apollo"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500 font-mono"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
              >
                Go
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
