import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';

const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('ALL');
  const [search, setSearch] = useState('');

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API_BASE_URL}/api/admin/audit-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const matchesFilter = filterType === 'ALL' || log.type === filterType;
    const q = search.toLowerCase();
    const matchesSearch =
      log.action?.toLowerCase().includes(q) ||
      log.actor?.toLowerCase().includes(q) ||
      log.target?.toLowerCase().includes(q) ||
      log.details?.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const formatDate = (isoStr) => {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(isoStr);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">System Audit Trail &amp; Activity Log</h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete chronological record of all administrative actions, audit reviews, loan sanctions, and user onboarding.
          </p>
        </div>
        <button
          onClick={fetchLogs}
          className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-2 rounded-xl transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <span>🔄</span>
          <span>Refresh Trail</span>
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'All Activities' },
            { id: 'VERIFICATION_AUDIT', label: 'Audits (Approve/Reject)' },
            { id: 'LOAN_SANCTIONED', label: 'Issued Loans' },
            { id: 'USER_ONBOARDED', label: 'User Onboarding' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                filterType === tab.id
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit trail..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-purple-600"
          />
          <span className="absolute left-3 top-2 text-slate-400 text-xs">🔍</span>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 font-medium">Loading audit history...</div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No activity matching filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase text-xs font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Event Type</th>
                  <th className="p-4">Action</th>
                  <th className="p-4">Performed By</th>
                  <th className="p-4">Target Entity</th>
                  <th className="p-4">Details / Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-xs">
                {filteredLogs.map((log, index) => (
                  <tr key={index} className="hover:bg-slate-50/80 transition">
                    <td className="p-4 text-slate-500 whitespace-nowrap font-sans">
                      {formatDate(log.timestamp)}
                    </td>

                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.type === 'VERIFICATION_AUDIT'
                          ? 'bg-amber-100 text-amber-800'
                          : log.type === 'LOAN_SANCTIONED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}>
                        {log.type}
                      </span>
                    </td>

                    <td className="p-4 font-bold text-slate-900 font-sans">
                      {log.action}
                    </td>

                    <td className="p-4 font-sans">
                      <div className="font-semibold text-slate-800">{log.actor}</div>
                      <span className="text-[10px] text-purple-600 font-bold bg-purple-50 px-1 py-0.2 rounded">
                        {log.actor_role}
                      </span>
                    </td>

                    <td className="p-4 font-semibold text-slate-800 font-sans">
                      {log.target}
                    </td>

                    <td className="p-4 text-slate-600 max-w-xs truncate font-sans">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminAuditLogs;

