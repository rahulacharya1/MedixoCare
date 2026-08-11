import React, { useState } from 'react';
import { Lock, ShieldAlert, CheckCircle2, Zap } from 'lucide-react';

export default function TrialLockoutModal({ isOpen, hospitalName, onSelectPlan }) {
  if (!isOpen) return null;

  const [selectedPlan, setSelectedPlan] = useState('pro');

  const plans = [
    {
      id: 'starter',
      name: 'Starter Clinic',
      price: '$49/mo',
      features: ['Up to 5 Doctors', 'Unlimited Patients', 'Standard EMR & Billing'],
    },
    {
      id: 'pro',
      name: 'Hospital Pro',
      price: '$149/mo',
      popular: true,
      features: ['Unlimited Doctors & Staff', 'Multi-department Management', '24/7 Priority Support', 'Subdomain Custom Branding'],
    },
    {
      id: 'enterprise',
      name: 'Enterprise Network',
      price: '$399/mo',
      features: ['Multi-Branch Support', 'Custom Integration APIs', 'Dedicated Account Manager'],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-8 shadow-2xl space-y-6">
        
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">
            14-Day Free Trial Expired
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your free trial for <strong className="text-slate-900">{hospitalName || 'your hospital'}</strong> has ended. Select a plan below to unlock full dashboard access and restore clinical write features.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((p) => {
            const isSelected = selectedPlan === p.id;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPlan(p.id)}
                className={`relative p-5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/50 shadow-lg scale-102'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full">
                    Recommended
                  </span>
                )}
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{p.name}</h3>
                  <div className="text-2xl font-black text-blue-600 my-2">{p.price}</div>
                  <ul className="space-y-1.5 text-xs text-slate-600 mt-3">
                    {p.features.map((f, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2">
          <button
            onClick={() => onSelectPlan && onSelectPlan(selectedPlan)}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl text-base shadow-xl shadow-blue-200 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01]"
          >
            <Zap className="w-5 h-5 fill-current" />
            <span>Subscribe & Unlock Full Access ({plans.find(p => p.id === selectedPlan)?.name})</span>
          </button>
        </div>

        <p className="text-center text-xs text-slate-400">
          Need help or custom billing? Contact support@medixocare.in
        </p>

      </div>
    </div>
  );
}
