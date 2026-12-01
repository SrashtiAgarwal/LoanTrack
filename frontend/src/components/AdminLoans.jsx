import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';
// added some comments
const AdminLoans = () => {
  const [loans, setLoans] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    user_id: '',
    loan_id: `LN-${Math.floor(100000 + Math.random() * 900000)}`,
    purpose: '',
    amount: '',
    tenure_months: '',
    interest_rate: '8.5',
  });

  const fetchLoans = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API_BASE_URL}/api/admin/loans`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setLoans(data.loans || []);
      }
    } catch (err) {
      console.error('Failed to fetch loans:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBeneficiaries = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API_BASE_URL}/api/admin/beneficiaries`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setBeneficiaries(data.beneficiaries || []);
      }
    } catch (err) {
      console.error('Failed to fetch beneficiaries:', err);
    }
  };

  useEffect(() => {
    fetchLoans();
    fetchBeneficiaries();
  }, []);

  const handleCreateLoan = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const token = localStorage.getItem('access_token');
      const payload = {
        user_id: formData.user_id,
        loan_id: formData.loan_id,
        purpose: formData.purpose,
        amount: parseFloat(formData.amount),
        tenure_months: parseInt(formData.tenure_months),
        interest_rate: formData.interest_rate ? parseFloat(formData.interest_rate) : null,
      };

      const res = await fetch(`${API_BASE_URL}/api/admin/loans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        alert(data.message || 'Loan Sanctioned Successfully!');
        setIsModalOpen(false);
        setFormData({
          user_id: '',
          loan_id: `LN-${Math.floor(100000 + Math.random() * 900000)}`,
          purpose: '',
          amount: '',
          tenure_months: '',
          interest_rate: '8.5',
        });
        fetchLoans();
      } else {
        alert(data.detail || 'Failed to sanction loan');
      }
    } catch (err) {
      console.error('Error creating loan:', err);
      alert('Network error when issuing loan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLoan = async (loan) => {
    if (!window.confirm(`Are you sure you want to void/delete loan ${loan.loan_id}? This is an irreversible admin action.`)) {
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API_BASE_URL}/api/admin/loans/${loan.loan_id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        alert('Loan removed successfully!');
        fetchLoans();
      } else {
        const err = await res.json();
        alert(err.detail || 'Failed to delete loan');
      }
    } catch (err) {
      console.error('Error deleting loan:', err);
    }
  };

  const filteredLoans = loans.filter((l) => {
    const q = search.toLowerCase();
    return (
      l.loan_id?.toLowerCase().includes(q) ||
      l.user_id?.toLowerCase().includes(q) ||
      l.user_name?.toLowerCase().includes(q) ||
      l.purpose?.toLowerCase().includes(q)
    );
  });

  const totalDisbursed = loans.reduce((acc, l) => acc + (parseFloat(l.amount) || 0), 0);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Loans &amp; Sanctions Portfolio</h1>
          <p className="text-xs text-slate-500 mt-1">
            Super Admin power to review, issue, and manage credit allocations across all beneficiaries.
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              user_id: beneficiaries[0]?.email || '',
              loan_id: `LN-${Math.floor(100000 + Math.random() * 900000)}`,
              purpose: '',
              amount: '',
              tenure_months: '12',
              interest_rate: '8.5',
            });
            setIsModalOpen(true);
          }}
          className="bg-purple-600 hover:bg-purple-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-md text-sm transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>+ Sanction New Loan</span>
        </button>
      </div>

      {/* KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-400 uppercase">Total Sanctioned Loans</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{loans.length} Accounts</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-400 uppercase">Total Disbursed Capital</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">₹{totalDisbursed.toLocaleString('en-IN')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-400 uppercase">Average Ticket Size</div>
          <div className="text-2xl font-bold text-indigo-600 mt-1">
            ₹{loans.length > 0 ? Math.round(totalDisbursed / loans.length).toLocaleString('en-IN') : 0}
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Loan ID, Beneficiary name, or Purpose..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-200 transition"
          />
          <span className="absolute left-3.5 top-3 text-slate-400 text-sm">🔍</span>
        </div>
      </div>

      {/* Loans Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 font-medium">Loading loans...</div>
        ) : filteredLoans.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="font-semibold text-slate-700">No loans found</p>
            <p className="text-xs text-slate-400 mt-1">Use the "Sanction New Loan" button above to create one.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase text-xs font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-4">Loan ID</th>
                  <th className="p-4">Beneficiary</th>
                  <th className="p-4">Purpose</th>
                  <th className="p-4">Principal Amount</th>
                  <th className="p-4">Tenure / Rate</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLoans.map((loan) => (
                  <tr key={loan._id} className="hover:bg-slate-50/80 transition">
                    <td className="p-4 font-mono font-bold text-slate-900">
                      {loan.loan_id}
                    </td>

                    <td className="p-4">
                      <div className="font-semibold text-slate-800">{loan.user_name || loan.user_id}</div>
                      <div className="text-xs text-slate-400">{loan.user_id}</div>
                    </td>

                    <td className="p-4">
                      <span className="text-xs font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {loan.purpose}
                      </span>
                    </td>

                    <td className="p-4 font-bold text-slate-900">
                      ₹{Number(loan.amount).toLocaleString('en-IN')}
                    </td>

                    <td className="p-4 text-xs text-slate-600">
                      <div>{loan.tenure_months} Months</div>
                      <div className="text-slate-400">{loan.interest_rate ? `${loan.interest_rate}% p.a.` : 'Standard'}</div>
                    </td>

                    <td className="p-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                        {loan.status || 'Active'}
                      </span>
                    </td>

                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleDeleteLoan(loan)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition"
                      >
                        Void / Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sanction Loan Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center text-lg font-bold">
                  💼
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Sanction New Loan</h2>
                  <p className="text-xs text-slate-500">Super Admin Credit Issuance Portal</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateLoan} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Beneficiary Email / Account *
                </label>
                {beneficiaries.length > 0 ? (
                  <select
                    required
                    value={formData.user_id}
                    onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-200 transition bg-white"
                  >
                    <option value="">Select a registered beneficiary</option>
                    {beneficiaries.map((b) => (
                      <option key={b._id} value={b.email}>
                        {b.name} ({b.email})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="email"
                    required
                    value={formData.user_id}
                    onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                    placeholder="beneficiary@email.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-200 transition"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Loan ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.loan_id}
                    onChange={(e) => setFormData({ ...formData, loan_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-purple-600 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Principal Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="e.g. 50000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-600 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Loan Purpose / Asset To Purchase *
                </label>
                <input
                  type="text"
                  required
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  placeholder="e.g. Dairy Buffalo purchase, Sewing machine, Crop seed"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-600 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Tenure (Months) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.tenure_months}
                    onChange={(e) => setFormData({ ...formData, tenure_months: e.target.value })}
                    placeholder="e.g. 12"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-600 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Interest Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.interest_rate}
                    onChange={(e) => setFormData({ ...formData, interest_rate: e.target.value })}
                    placeholder="e.g. 8.5"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-600 transition"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 text-sm transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-md transition disabled:opacity-60"
                >
                  {submitting ? 'Sanctioning...' : 'Sanction Loan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLoans;

