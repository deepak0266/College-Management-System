export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export const todayInput = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const className = (c) => (c ? `${c.course} Year ${c.year} - ${c.section}` : '-');

export const pctTone = (p) => (p < 75 ? 'text-red-600' : p < 85 ? 'text-amber-600' : 'text-emerald-600');

export const GRADE_COLORS = {
  O: '#059669', 'A+': '#10b981', A: '#6366f1', 'B+': '#818cf8', B: '#f59e0b', C: '#f97316', F: '#dc2626',
};
