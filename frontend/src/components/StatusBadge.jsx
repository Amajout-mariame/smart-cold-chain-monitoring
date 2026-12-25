export default function StatusBadge({ value }) {
  const normalized = String(value || '').toLowerCase();
  const styles = {
    conform: 'bg-emerald-100 text-emerald-700',
    conforme: 'bg-emerald-100 text-emerald-700',
    non_conforme: 'bg-red-100 text-red-700',
    en_cours: 'bg-amber-100 text-amber-700',
    active: 'bg-emerald-100 text-emerald-700',
    closed: 'bg-slate-200 text-slate-600',
    online: 'bg-emerald-100 text-emerald-700',
    offline: 'bg-red-100 text-red-700',
    pending: 'bg-amber-100 text-amber-700',
    confirmed: 'bg-emerald-100 text-emerald-700',
    failed: 'bg-red-100 text-red-700',
    real: 'bg-sky-100 text-sky-700',
    simulated: 'bg-violet-100 text-violet-700',
  };

  return (
    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${styles[normalized] || 'bg-slate-100 text-slate-600'}`}>
      {String(value || 'unknown').replaceAll('_', ' ')}
    </span>
  );
}
