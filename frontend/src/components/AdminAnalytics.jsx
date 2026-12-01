import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';

const AdminAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${API_BASE_URL}/api/admin/analytics`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (res.ok) {
          setAnalytics(data);
        }
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  // Export Loans as CSV
  const handleExportLoansCSV = async () => {
    setExporting(true);
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API_BASE_URL}/api/admin/loans`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const loans = data.loans || [];

      if (loans.length === 0) {
        alert('No loans to export!');
        return;
      }

      // Convert to CSV
      const headers = ['Loan ID', 'Beneficiary Name', 'Beneficiary Email', 'Purpose', 'Amount', 'Tenure Months', 'Interest Rate', 'Status'];
      const rows = loans.map((l) => [
        `"${l.loan_id || ''}"`,
        `"${l.user_name || ''}"`,
        `"${l.user_id || ''}"`,
        `"${l.purpose || ''}"`,
        l.amount || 0,
        l.tenure_months || 0,
        l.interest_rate || 'N/A',
        `"${l.status || 'Active'}"`
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `LoanTrack_Loans_Report_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to generate CSV export.');
    } finally {
      setExporting(false);
    }
  };

  // Export Audits as CSV
  const handleExportAuditsCSV = async () => {
    setExporting(true);
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API_BASE_URL}/api/admin/verified-applications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const verified = data.submissions || [];

      const resRej = await fetch(`${API_BASE_URL}/api/admin/rejected-applications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const dataRej = await resRej.json();
      const rejected = dataRej.submissions || [];

      const all = [...verified, ...rejected];
      if (all.length === 0) {
        alert('No audits available to export!');
        return;
      }

      const headers = ['Loan ID', 'Beneficiary', 'Store Name', 'Bill Number', 'Amount Utilized', 'Purchase Date', 'Status', 'Audited By', 'Remark'];
      const rows = all.map((a) => [
        `"${a.loan_id || ''}"`,
        `"${a.user_name || a.user_id || ''}"`,
        `"${a.store_name || ''}"`,
        `"${a.bill_number || ''}"`,
        a.amount_utilized || 0,
        `"${a.purchase_date || ''}"`,
        `"${a.status || ''}"`,
        `"${a.reviewed_by || ''}"`,
        `"${(a.officer_remark || '').replace(/"/g, '""')}"`
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `LoanTrack_Audits_Report_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Audit export failed:', err);
      alert('Failed to export audits report.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500 font-medium">Loading portfolio analytics...</div>;
  }

  const summary = analytics?.summary || {};
  const purposes = analytics?.purpose_breakdown || [];
  const verifications = analytics?.verification_breakdown || {};
  const totalAudited = (verifications.approved || 0) + (verifications.rejected || 0);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Financial &amp; Portfolio Analytics</h1>
          <p className="text-xs text-slate-500 mt-1">
            Aggregated intelligence on capital deployment, loan purpose diversification, and audit compliance rates.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportLoansCSV}
            disabled={exporting}
            className="bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold px-4 py-2.5 rounded-xl border border-purple-200 text-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span>📥</span>
            <span>Export Loans CSV</span>
          </button>
          <button
            onClick={handleExportAuditsCSV}
            disabled={exporting}
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-md text-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span>📊</span>
            <span>Export Audits CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Total Portfolio Capital</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-2">
            ₹{Number(summary.total_disbursed || 0).toLocaleString('en-IN')}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">Across {summary.total_loans || 0} active loans</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Average Ticket Size</span>
          <div className="text-2xl font-extrabold text-purple-700 mt-2">
            ₹{Number(summary.average_loan_amount || 0).toLocaleString('en-IN')}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">Per sanctioned beneficiary</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Maximum Loan Sanctioned</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            ₹{Number(summary.max_loan_amount || 0).toLocaleString('en-IN')}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">Highest credit limit issued</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Audits Processed</span>
          <div className="text-2xl font-extrabold text-indigo-600 mt-2">
            {totalAudited} / {verifications.total || 0}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">{verifications.pending || 0} pending queue</span>
        </div>
      </div>

      {/* Analytics Visual Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Loan Purpose Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-800">Capital Allocation by Loan Purpose</h2>
              <p className="text-xs text-slate-500">Distribution across economic activities and asset categories</p>
            </div>
            <span className="text-lg">💼</span>
          </div>

          {purposes.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">No loan purpose data available.</p>
          ) : (
            <div className="space-y-4">
              {purposes.map((p, idx) => {
                const pct = summary.total_disbursed > 0
                  ? Math.round((p.total_amount / summary.total_disbursed) * 100)
                  : 0;
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-800">{p.purpose}</span>
                      <span className="font-semibold text-slate-600">
                        ₹{Number(p.total_amount).toLocaleString('en-IN')} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-purple-600 h-2.5 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(pct, 5)}%` }}
                      ></div>
                    </div>
                    <div className="text-[10px] text-slate-400 text-right">{p.count} accounts</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Verification & Compliance Pipeline */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-800">Verification &amp; Audit Pipeline</h2>
                <p className="text-xs text-slate-500">Compliance health and field inspection outcomes</p>
              </div>
              <span className="text-lg">🛡️</span>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-center">
                <span className="text-[10px] uppercase font-bold text-amber-700 block">Pending</span>
                <span className="text-2xl font-extrabold text-amber-800 mt-1 block">
                  {verifications.pending || 0}
                </span>
                <span className="text-[11px] text-amber-600">Awaiting audit</span>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
                <span className="text-[10px] uppercase font-bold text-emerald-700 block">Approved</span>
                <span className="text-2xl font-extrabold text-emerald-800 mt-1 block">
                  {verifications.approved || 0}
                </span>
                <span className="text-[11px] text-emerald-600">Assets verified</span>
              </div>

              <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-center">
                <span className="text-[10px] uppercase font-bold text-rose-700 block">Rejected</span>
                <span className="text-2xl font-extrabold text-rose-800 mt-1 block">
                  {verifications.rejected || 0}
                </span>
                <span className="text-[11px] text-rose-600">Audit failed</span>
              </div>
            </div>

            {/* Turnaround / Success Rate */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex justify-between items-center text-xs font-semibold mb-2">
                <span className="text-slate-700">Audit Approval Success Rate</span>
                <span className="text-emerald-700 font-bold">
                  {totalAudited > 0 ? Math.round((verifications.approved / totalAudited) * 100) : 0}%
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-3 transition-all duration-500"
                  style={{
                    width: `${totalAudited > 0 ? (verifications.approved / totalAudited) * 100 : 0}%`,
                  }}
                  title="Approved"
                ></div>
                <div
                  className="bg-rose-500 h-3 transition-all duration-500"
                  style={{
                    width: `${totalAudited > 0 ? (verifications.rejected / totalAudited) * 100 : 0}%`,
                  }}
                  title="Rejected"
                ></div>
              </div>
            </div>
          </div>

          <div className="mt-6 text-[11px] text-slate-400 text-center">
            Audited data is synchronized directly with cloud asset verification records.
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalytics;

