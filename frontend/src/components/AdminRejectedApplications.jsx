import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';
import AiVerification, { AiVerificationBadge } from './AiVerification';

const AdminRejectedApplications = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSub, setSelectedSub] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [search, setSearch] = useState('');

  const fetchRejected = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API_BASE_URL}/api/admin/rejected-applications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setSubmissions(data.submissions || []);
      }
    } catch (err) {
      console.error('Failed to fetch rejected applications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRejected();
  }, []);

  const filtered = submissions.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.loan_id?.toLowerCase().includes(q) ||
      s.user_name?.toLowerCase().includes(q) ||
      s.user_id?.toLowerCase().includes(q) ||
      s.store_name?.toLowerCase().includes(q) ||
      s.reviewed_by?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Rejected Applications Archive</h1>
          <p className="text-xs text-slate-500 mt-1">
            Audit history of non-compliant loan utilization claims, incorrect invoices, and rejected asset verifications.
          </p>
        </div>
        <div className="text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
          ✕ {submissions.length} Rejected Records
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Loan ID, Beneficiary, Store, or Reviewer Name..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-200 transition"
          />
          <span className="absolute left-3.5 top-3 text-slate-400 text-sm">🔍</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 font-medium">Loading rejected archive...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="font-semibold text-slate-700">No rejected applications found</p>
            <p className="text-xs text-slate-400 mt-1">Clean compliance record!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase text-xs font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-4">Loan ID</th>
                  <th className="p-4">Beneficiary</th>
                  <th className="p-4">Store / Invoice</th>
                  <th className="p-4">Amount Claimed</th>
                  <th className="p-4">Rejected By</th>
                  <th className="p-4">Rejection Reason</th>
                  <th className="p-4">AI Review Result</th>
                  <th className="p-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((sub) => (
                  <tr key={sub._id} className="hover:bg-slate-50/80 transition">
                    <td className="p-4 font-mono font-bold text-slate-900">{sub.loan_id}</td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-800">{sub.user_name || sub.user_id}</div>
                      <div className="text-xs text-slate-400">{sub.user_id}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-slate-700">{sub.store_name}</div>
                      <div className="text-xs text-slate-400">Bill: {sub.bill_number}</div>
                    </td>
                    <td className="p-4 font-bold text-rose-600">
                      ₹{Number(sub.amount_utilized).toLocaleString('en-IN')}
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-800 text-xs">{sub.reviewed_by || 'Officer'}</div>
                      <span className="text-[10px] text-purple-600 font-bold bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100">
                        {sub.reviewed_by_role || 'Auditor'}
                      </span>
                    </td>
                    <td className="p-4 max-w-xs truncate text-xs text-slate-600">
                      {sub.officer_remark || 'No specific reason recorded.'}
                    </td>
                    <td className="p-4"><AiVerificationBadge status={sub.ai_review?.status} /></td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => setSelectedSub(sub)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-xl text-xs transition cursor-pointer"
                      >
                        Inspect 👁️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedSub && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-xl w-full shadow-2xl space-y-4 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-rose-600 text-lg font-bold">✕</span>
                <h2 className="text-base font-bold text-slate-900">Rejected Audit Details</h2>
              </div>
              <button
                onClick={() => setSelectedSub(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <span className="text-slate-400 block font-semibold uppercase text-[10px]">Beneficiary</span>
                <span className="font-bold text-slate-800 text-sm">{selectedSub.user_name}</span>
                <span className="text-[11px] text-slate-400 block">{selectedSub.user_id}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold uppercase text-[10px]">Loan ID</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{selectedSub.loan_id}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold uppercase text-[10px]">Store / Vendor</span>
                <span className="font-semibold text-slate-800">{selectedSub.store_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold uppercase text-[10px]">Invoice / Bill No.</span>
                <span className="font-semibold text-slate-800">{selectedSub.bill_number}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold uppercase text-[10px]">Amount Claimed</span>
                <span className="font-bold text-rose-600 text-sm">
                  ₹{Number(selectedSub.amount_utilized).toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold uppercase text-[10px]">Purchase Date</span>
                <span className="font-semibold text-slate-800">{selectedSub.purchase_date}</span>
              </div>
              <div className="col-span-2 pt-2 border-t border-slate-200">
                <span className="text-slate-400 block font-semibold uppercase text-[10px]">Rejected By</span>
                <span className="font-bold text-slate-800">{selectedSub.reviewed_by || 'Officer'}</span>
                <div className="mt-1 bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                  <span className="text-[11px] font-bold text-rose-800 block">Auditor's Rejection Remark:</span>
                  <p className="text-xs text-rose-700 mt-0.5">
                    {selectedSub.officer_remark || 'No detailed remark was provided.'}
                  </p>
                </div>
              </div>
            </div>

            <AiVerification review={selectedSub.ai_review} />

            {/* Proof Buttons */}
            <div className="grid grid-cols-2 gap-3">
              {selectedSub.bill_image_path && (
                <button
                  type="button"
                  onClick={() => setPreviewImage({ url: selectedSub.bill_image_path, title: 'Rejected Bill Invoice' })}
                  className="w-full text-xs text-purple-700 font-bold bg-purple-50 hover:bg-purple-100 py-2.5 rounded-xl border border-purple-200 transition"
                >
                  View Bill Proof 📄
                </button>
              )}
              {selectedSub.asset_image_path && (
                <button
                  type="button"
                  onClick={() => setPreviewImage({ url: selectedSub.asset_image_path, title: 'Rejected Asset Photo' })}
                  className="w-full text-xs text-purple-700 font-bold bg-purple-50 hover:bg-purple-100 py-2.5 rounded-xl border border-purple-200 transition"
                >
                  View Asset Photo 📷
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 z-60"
          onClick={() => setPreviewImage(null)}
        >
          <div className="bg-white rounded-3xl p-4 max-w-2xl w-full shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-3">
              <span className="font-bold text-slate-800 text-sm">{previewImage.title}</span>
              <button onClick={() => setPreviewImage(null)} className="text-slate-400 hover:text-slate-600 font-bold text-lg">
                ✕
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto flex items-center justify-center bg-slate-100 rounded-2xl p-2">
              <img src={previewImage.url} alt={previewImage.title} className="max-h-[65vh] w-auto object-contain rounded-xl" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRejectedApplications;

