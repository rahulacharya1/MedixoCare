import React from 'react';
import { Clock, AlertTriangle, ShieldCheck, ArrowRight } from 'lucide-react';

export default function TrialExpiryBanner({ daysRemaining, isExpired, subscriptionStatus, onUpgradeClick }) {
  if (subscriptionStatus === 'ACTIVE') return null;

  return (
    <div className={`w-full py-3 px-4 shadow-sm text-sm font-semibold flex items-center justify-between flex-wrap gap-2 transition-all ${
      isExpired 
        ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white'
        : daysRemaining <= 3
          ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white'
          : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
    }`}>
      <div className="flex items-center gap-2.5">
        {isExpired ? (
          <AlertTriangle className="w-5 h-5 animate-bounce text-amber-200" />
        ) : (
          <Clock className="w-5 h-5 text-blue-200" />
        )}
        <span>
          {isExpired ? (
            <span><strong>Trial Expired:</strong> Your 14-Day Free Trial has ended. Write actions are restricted.</span>
          ) : (
            <span>You have <strong className="bg-white/20 px-2 py-0.5 rounded-md">{daysRemaining} {daysRemaining === 1 ? 'day' : 'days'} left</strong> in your 14-Day Free Trial.</span>
          )}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onUpgradeClick}
          className="bg-white text-slate-900 hover:bg-slate-100 font-bold px-4 py-1.5 rounded-xl text-xs shadow transition-transform hover:scale-105 flex items-center gap-1.5 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Upgrade Plan</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
