import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../api';

const AdminDashboard = () => {
  const [adminName, setAdminName] = useState('Admin');
  const [stats, setStats] = useState({
    totalLoans: 0,
    totalDisbursed: 0,
    totalBeneficiaries: 0,
    totalOfficers: 0,
    totalAdmins: 0,
    pendingReviews: 0,
    approvedCount: 0,
    rejectedCount: 0,
    approvalRate: 0,
    officerPerformance: [],
    recentVerifications: [],
    recentLoans: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedName = localStorage.getItem('user_name');
    if (savedName) {
      setAdminName(savedName.split(' ')[0]);
    }

    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${API_BASE_URL}/api/admin/dashboard-stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (res.ok) {
          setStats({
            totalLoans: data.total_loans || 0,
            totalDisbursed: data.total_disbursed || 0,
            totalBeneficiaries: data.total_beneficiaries || 0,
            totalOfficers: data.total_officers || 0,
            totalAdmins: data.total_admins || 0,
            pendingReviews: data.pending_reviews || 0,
            approvedCount: data.approved_count || 0,
            rejectedCount: data.rejected_count || 0,
            approvalRate: data.approval_rate || 0,
            officerPerformance: data.officer_performance || [],
            recentVerifications: data.recent_verifications || [],
            recentLoans: data.recent_loans || [],
          });
        }
      } catch (err) {
        console.error('Failed to load admin stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 font-medium">
        <div className="inline-block animate-spin w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full mb-3"></div>
        <p>Loading Super Admin Console...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-2xl p-7 text-white shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-purple-500/10 to-transparent pointer-events-none"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-purple-500/20 text-purple-300 border border-purple-400/30">
              Root Administrator
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome, Super Admin {adminName}! 👑
          </h1>
          <p className="text-purple-200 text-sm max-w-xl mt-1">
            Complete executive oversight across loan schemes, verification auditing, officer management, and system-wide asset compliance.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <Link
            to="/admin/officers"
            className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl shadow-md text-sm transition flex items-center gap-2"
          >
            <span>+ Add Officer</span>
          </Link>
          <Link
            to="/admin/pending-reviews"
            className="bg-white text-slate-900 hover:bg-purple-50 font-bold px-4 py-2.5 rounded-xl shadow-md text-sm transition flex items-center gap-2"
          >
            <span>Audit Queue ({stats.pendingReviews}) →</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Total Loans */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-purple-300 transition">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Loans</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900">{stats.totalLoans}</span>
            <span className="text-lg">💼</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Active loan records</p>
        </div>

        {/* Total Disbursed */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-purple-300 transition">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Disbursed Volume</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-emerald-600">
              ₹{Number(stats.totalDisbursed).toLocaleString('en-IN')}
            </span>
            <span className="text-lg">💰</span>
          </div>
          <p className="text-[11px] text-emerald-600/80 mt-1">Total funded capital</p>
        </div>

        {/* Total Beneficiaries */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-purple-300 transition">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Beneficiaries</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-blue-600">{stats.totalBeneficiaries}</span>
            <span className="text-lg">👥</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Registered recipients</p>
        </div>

        {/* Active Officers */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-purple-300 transition">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Field Officers</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-purple-600">{stats.totalOfficers}</span>
            <span className="text-lg">🛡️</span>
          </div>
          <p className="text-[11px] text-purple-600/80 mt-1">Auditors &amp; Officers</p>
        </div>

        {/* Pending Audits */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-amber-300 transition">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pending Audits</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-amber-600">{stats.pendingReviews}</span>
            <span className="text-lg">⏳</span>
          </div>
          <p className="text-[11px] text-amber-600/80 mt-1">Awaiting verification</p>
        </div>

        {/* Approval Rate */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-emerald-300 transition">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Approval Rate</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-emerald-600">{stats.approvalRate}%</span>
            <span className="text-lg">📈</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">{stats.approvedCount} approved / {stats.rejectedCount} rejected</p>
        </div>
      </div>

      {/* Admin Action Hub */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
        <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
          <span>⚡</span>
          <span>Super Admin Quick Hub</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/admin/officers"
            className="group p-4 rounded-xl border border-slate-200 hover:border-purple-400 hover:bg-purple-50/40 transition flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center text-xl group-hover:bg-purple-600 group-hover:text-white transition">
              🛡️
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm group-hover:text-purple-700">
                Manage Officers
              </h3>
              <p className="text-xs text-slate-500">Onboard and manage officers</p>
            </div>
          </Link>

          <Link
            to="/admin/loans"
            className="group p-4 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 transition flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl group-hover:bg-emerald-600 group-hover:text-white transition">
              💼
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm group-hover:text-emerald-700">
                Sanction New Loan
              </h3>
              <p className="text-xs text-slate-500">Issue loans to beneficiaries</p>
            </div>
          </Link>

          <Link
            to="/admin/beneficiaries"
            className="group p-4 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center text-xl group-hover:bg-blue-600 group-hover:text-white transition">
              👥
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm group-hover:text-blue-700">
                Beneficiary Registry
              </h3>
              <p className="text-xs text-slate-500">Register and audit accounts</p>
            </div>
          </Link>

          <Link
            to="/admin/audit-logs"
            className="group p-4 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl group-hover:bg-indigo-600 group-hover:text-white transition">
              📋
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm group-hover:text-indigo-700">
                System Audit Trail
              </h3>
              <p className="text-xs text-slate-500">View real-time event logs</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Grid: Officer Performance Table & Recent Platform Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Officer Workload & Performance (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-800">Officer Workload &amp; Audit Performance</h2>
              <p className="text-xs text-slate-500">Monitoring field audits and reviewer throughput</p>
            </div>
            <Link
              to="/admin/officers"
              className="text-xs font-bold text-purple-600 hover:text-purple-700 hover:underline"
            >
              View All Officers →
            </Link>
          </div>

          {stats.officerPerformance.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              No officers found. Use "Add Officer" to onboard your first field officer!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Officer</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-center">Reviews</th>
                    <th className="p-3 text-center">Approvals</th>
                    <th className="p-3 text-center">Rejections</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.officerPerformance.map((off, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition">
                      <td className="p-3">
                        <div className="font-semibold text-slate-800 text-sm">{off.name}</div>
                        <div className="text-[11px] text-slate-400">{off.email}</div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          off.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}>
                          {off.status || 'Active'}
                        </span>
                      </td>
                      <td className="p-3 text-center font-bold text-slate-800">
                        {off.reviews_done}
                      </td>
                      <td className="p-3 text-center font-bold text-emerald-600">
                        {off.approvals}
                      </td>
                      <td className="p-3 text-center font-bold text-rose-600">
                        {off.rejections}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Live System Activity Feed (1 col) */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-800">Recent Proof Submissions</h2>
              <Link to="/admin/pending-reviews" className="text-xs text-purple-600 font-bold hover:underline">
                Audit
              </Link>
            </div>

            {stats.recentVerifications.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No recent proofs submitted.</p>
            ) : (
              <div className="space-y-3">
                {stats.recentVerifications.map((item) => (
                  <div
                    key={item._id}
                    className="p-3 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/60 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-800">
                        {item.loan_id} — {item.store_name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.user_name || item.user_id} • ₹{Number(item.amount_utilized).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.status === 'Approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : item.status === 'Rejected'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/admin/analytics"
            className="mt-4 block text-center py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
          >
            Explore System Analytics &amp; Reports →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

