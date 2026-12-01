import React from 'react';
import { NavLink } from 'react-router-dom';

function AdminSidebar() {
  const menuItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/admin/officers', label: 'Manage Officers', icon: '🛡️', badge: 'Admin' },
    { path: '/admin/users', label: 'User Directory', icon: '👥' },
    { path: '/admin/loans', label: 'All Loans', icon: '💼' },
    { path: '/admin/beneficiaries', label: 'Beneficiaries', icon: '🤝' },
    { path: '/admin/pending-reviews', label: 'Pending Audits', icon: '⏳' },
    { path: '/admin/verified-applications', label: 'Verified Audits', icon: '✅' },
    { path: '/admin/rejected-applications', label: 'Rejected Audits', icon: '❌' },
    { path: '/admin/audit-logs', label: 'Audit Trail', icon: '📋' },
    { path: '/admin/analytics', label: 'Analytics & Reports', icon: '📈' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 select-none">
      <div className="overflow-y-auto max-h-[calc(100vh-100px)]">
        {/* Portal Branding Header */}
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-purple-700 to-indigo-600 rounded-xl flex items-center justify-center text-white text-xl font-bold shadow-md shadow-purple-600/20">
            👑
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-base leading-tight">LoanTrack</h1>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
              Admin Portal
            </span>
          </div>
        </div>

        {/* Sidebar Menu Items */}
        <nav className="p-4 space-y-1">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/30'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <div className="flex items-center gap-2.5">
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded font-bold bg-purple-200 text-purple-900">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Admin System Info Footer */}
      <div className="p-4 border-t border-slate-100">
        <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-100 rounded-xl p-3 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-purple-900">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            System Live
          </div>
          <p className="text-[11px] text-purple-700/80 mt-0.5">Super Admin Mode Enabled</p>
          <div className="mt-2 text-[10px] text-slate-400 font-mono">
            FastAPI + MongoDB Engine
          </div>
        </div>
      </div>
    </aside>
  );
}

export default AdminSidebar;

