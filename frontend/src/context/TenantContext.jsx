import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const TenantContext = createContext(null);

export const TenantProvider = ({ children }) => {
  const [subdomain, setSubdomainState] = useState(() => {
    // 1. Check window hostname
    const host = window.location.hostname;
    if (host && !['localhost', '127.0.0.1'].includes(host) && !host.match(/^\d+\.\d+\.\d+\.\d+$/)) {
      const parts = host.split('.');
      if (parts.length >= 3) {
        return parts[0].toLowerCase().replace(/[^a-z0-9]/g, '');
      }
    }
    // 2. Check URL query string
    const params = new URLSearchParams(window.location.search);
    if (params.get('subdomain')) {
      return params.get('subdomain').toLowerCase().replace(/[^a-z0-9]/g, '');
    }
    // 3. Check localStorage fallback
    return localStorage.getItem('medixocare_tenant_subdomain') || 'apollo';
  });

  const [tenant, setTenant] = useState(null);
  const [loadingTenant, setLoadingTenant] = useState(true);
  const [hospitalsList, setHospitalsList] = useState([]);

  // Sync axios header whenever subdomain changes
  useEffect(() => {
    if (subdomain) {
      axios.defaults.headers.common['X-Hospital-Subdomain'] = subdomain;
      localStorage.setItem('medixocare_tenant_subdomain', subdomain);
    } else {
      delete axios.defaults.headers.common['X-Hospital-Subdomain'];
      localStorage.removeItem('medixocare_tenant_subdomain');
    }
    fetchTenantContext();
  }, [subdomain]);

  const fetchTenantContext = async () => {
    setLoadingTenant(true);
    try {
      const res = await axios.get('/api/hospitals/current/');
      if (res.data?.success && res.data.hospital) {
        setTenant(res.data.hospital);
      } else {
        setTenant({
          name: 'Apollo Super Speciality Hospital',
          subdomain: 'apollo',
          accent_color: '#0ea5e9',
          subscription_status: 'TRIAL',
          days_remaining: 14,
          is_trial_expired: false,
        });
      }
    } catch (err) {
      setTenant({
        name: 'Apollo Super Speciality Hospital',
        subdomain: 'apollo',
        accent_color: '#0ea5e9',
        subscription_status: 'TRIAL',
        days_remaining: 14,
        is_trial_expired: false,
      });
    } finally {
      setLoadingTenant(false);
    }
  };

  const switchSubdomain = (newSubdomain) => {
    const cleaned = (newSubdomain || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    setSubdomainState(cleaned);
  };

  return (
    <TenantContext.Provider value={{
      subdomain,
      tenant,
      loadingTenant,
      switchSubdomain,
      refreshTenant: fetchTenantContext,
    }}>
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = () => useContext(TenantContext);
