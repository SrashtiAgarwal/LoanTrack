import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';
import AiVerification, { AiVerificationBadge } from './AiVerification';

const AdminPendingReviews = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSub, setSelectedSub] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [remark, setRemark] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const fetchPendingReviews = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API_BASE_URL}/api/admin/pending-reviews`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setSubmissions(data.submissions || []);
      }
    } catch (err) {
      console.error('Failed to fetch pending reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingReviews();
  }, []);

  const handleAction = async (subId, status) => {
    if (!window.confirm(`Are you sure you want to mark this application as ${status}?`)) return;

    setSubmittingAction(true);
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API_BASE_URL}/api/admin/verification-action/${subId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          remark: remark.trim(),
        }),
      });

      if (res.ok) {
        alert(`Application successfully marked as ${status} by Admin!`);
        setSelectedSub(null);
        setRemark('');
        fetchPendingReviews();
      } else {
        const errData = await res.json();
        alert(errData.detail || 'Failed to update audit status');
      }
    } catch (err) {
      console.error('Error updating status:', err);
    } finally {
      setSubmittingAction(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Pending Verification Audits</h1>
          <p className="text-xs text-slate-500 mt-1">
            Super Admin direct audit review queue. Verify vendor bills, physical asset photographs, and approve or reject submissions.
          </p>
        </div>
        <div className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
          ⏳ {submissions.length} Submissions Awaiting Review
        </div>
      </div>

      {/* Submissions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 font-medium">Loading audit queue...</div>
        ) : submissions.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="text-base font-bold text-slate-700">All caught up! 🎉</p>
            <p className="text-xs text-slate-400 mt-1">There are no pending verification audits at this moment.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase text-xs font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-4">Loan ID</th>
                  <th className="p-4">Beneficiary</th>
                  <th className="p-4">Store / Bill No.</th>
                  <th className="p-4">Utilized Amount</th>
                  <th className="p-4">Purchase Date</th>
                  <th className="p-4">AI Review Result</th>
                  <th className="p-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((sub) => (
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
                    <td className="p-4 font-bold text-purple-700">
                      ₹{Number(sub.amount_utilized).toLocaleString('en-IN')}
                    </td>
                    <td className="p-4 text-xs text-slate-600">{sub.purchase_date}</td>
                    <td className="p-4"><AiVerificationBadge status={sub.ai_review?.status} /></td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => {
                          setSelectedSub(sub);
                          setRemark('');
                        }}
                        className="bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold px-3.5 py-1.5 rounded-xl text-xs transition cursor-pointer"
                      >
                        Inspect Proofs 🔍
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit Detail & Review Modal */}
      {selectedSub && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-xl w-full shadow-2xl space-y-4 border border-slate-100 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span>
                <h2 className="text-base font-bold text-slate-900">Admin Audit Review</h2>
              </div>
              <button
                onClick={() => setSelectedSub(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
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
                <span className="text-slate-400 block font-semibold uppercase text-[10px]">Utilized Amount</span>
                <span className="font-bold text-purple-700 text-sm">
                  ₹{Number(selectedSub.amount_utilized).toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold uppercase text-[10px]">Purchase Date</span>
                <span className="font-semibold text-slate-800">{selectedSub.purchase_date}</span>
              </div>
              {selectedSub.description && (
                <div className="col-span-2 pt-1 border-t border-slate-200/60">
                  <span className="text-slate-400 block font-semibold uppercase text-[10px]">Asset Description</span>
                  <span className="text-slate-700">{selectedSub.description}</span>
                </div>
              )}
            </div>

            <AiVerification review={selectedSub.ai_review} />

            {/* Proof Documents Section */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase">Verification Evidence</span>
              <div className="grid grid-cols-2 gap-3">
                <div className="border border-slate-200 rounded-xl p-3 text-center bg-slate-50/50">
                  <span className="text-[11px] text-slate-500 block mb-1.5 font-medium">Invoice / Bill Receipt</span>
                  {selectedSub.bill_image_path ? (
                    <button
                      type="button"
                      onClick={() => setPreviewImage({ url: selectedSub.bill_image_path, title: 'Bill / Invoice Proof' })}
                      className="w-full text-xs text-purple-700 font-bold hover:bg-purple-100 bg-purple-50 py-2 rounded-xl border border-purple-200 transition cursor-pointer"
                    >
                      View Invoice File 📄
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 italic">No bill document uploaded</span>
                  )}
                </div>

                <div className="border border-slate-200 rounded-xl p-3 text-center bg-slate-50/50">
                  <span className="text-[11px] text-slate-500 block mb-1.5 font-medium">Physical Asset Photo</span>
                  {selectedSub.asset_image_path ? (
                    <button
                      type="button"
                      onClick={() => setPreviewImage({ url: selectedSub.asset_image_path, title: 'Physical Asset Photo' })}
                      className="w-full text-xs text-purple-700 font-bold hover:bg-purple-100 bg-purple-50 py-2 rounded-xl border border-purple-200 transition cursor-pointer"
                    >
                      View Asset Photo 📷
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 italic">No asset photo uploaded</span>
                  )}
                </div>
              </div>
            </div>

            {/* Admin Audit Remark Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Admin Audit Remarks / Directives
              </label>
              <textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Enter audit approval remarks or mandatory reason for rejection..."
                rows={2}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-200 transition"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={submittingAction}
                onClick={() => handleAction(selectedSub._id, 'Rejected')}
                className="flex-1 py-2.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition cursor-pointer disabled:opacity-50"
              >
                ✕ Reject Proof
              </button>
              <button
                type="button"
                disabled={submittingAction}
                onClick={() => handleAction(selectedSub._id, 'Approved')}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition cursor-pointer disabled:opacity-50"
              >
                ✓ Approve Utilization
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Image Previews */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 z-60 animate-in fade-in"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-white rounded-3xl p-4 max-w-2xl w-full shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-3">
              <span className="font-bold text-slate-800 text-sm">{previewImage.title}</span>
              <button
                onClick={() => setPreviewImage(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                ✕
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto flex items-center justify-center bg-slate-100 rounded-2xl p-2">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-[65vh] w-auto object-contain rounded-xl shadow-xs"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPendingReviews;

