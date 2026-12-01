const aiReviewResults = {
  approved: { label: 'AI Approved', color: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'AI Rejected', color: 'bg-rose-100 text-rose-800' },
  unavailable: { label: 'AI Unavailable', color: 'bg-amber-100 text-amber-900' },
  missing: { label: 'No AI result', color: 'bg-slate-100 text-slate-600' },
};

const previousStatuses = { preapproved: 'approved', needs_review: 'rejected' };

export function AiVerificationBadge({ status }) {
  const { label, color } = aiReviewResults[previousStatuses[status] ?? status] ?? aiReviewResults.missing;
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{label}</span>;
}

export function AiVerificationFindings({ findings }) {
  if (!findings?.length) return null;
  return (
    <ul className="list-disc space-y-1 pl-4">
      {findings.map((finding) => <li key={finding}>{finding}</li>)}
    </ul>
  );
}

export default function AiVerification({ review }) {
  if (!review) return null;
  const evidence = review.evidence;
  const fields = [
    ['Loan purpose', review.loan_purpose],
    ['Vendor read from invoice', evidence?.vendor],
    ['Invoice number read', evidence?.invoice_number],
    ['Purchase date read', evidence?.purchase_date],
    ['Invoice total read', evidence?.total_inr != null ? `₹${evidence.total_inr.toLocaleString('en-IN')}` : null],
    ['Billed items', evidence?.invoice_items],
    ['Asset seen in photo', evidence?.photographed_asset],
  ];

  return (
    <section className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">AI review result</h3>
        <AiVerificationBadge status={review.status} />
      </div>
      <AiVerificationFindings findings={review.findings} />
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {fields.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="min-w-0 break-words">
            <dt className="font-semibold">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-slate-600">Photo origin remains unverified. An officer or admin makes the final decision.</p>
    </section>
  );
}
