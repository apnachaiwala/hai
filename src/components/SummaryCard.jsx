export default function SummaryCard({ icon: Icon, label, value, note, tone = 'tea' }) {
  const tones = { tea: 'bg-tea-500/15 text-tea-600', leaf: 'bg-leaf-500/15 text-leaf-600', brown: 'bg-brown-800/10 text-brown-800' };
  return (
    <div className="card flex items-center gap-3">
      <div className={`rounded-xl p-3 ${tones[tone]}`}><Icon size={24} /></div>
      <div className="min-w-0">
        <p className="text-sm text-brown-700">{label}</p>
        <p className="truncate text-xl font-bold sm:text-2xl">{value}</p>
        {note && <p className="text-xs text-brown-700">{note}</p>}
      </div>
    </div>
  );
}
