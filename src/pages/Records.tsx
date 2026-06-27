import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, X, FileText, Stethoscope, FlaskConical, Search } from 'lucide-react';
import { api } from '../services/api';
import { HealthRecord } from '../types';
import { toast } from '../components/ui/toaster';
import AppLayout from '../components/AppLayout';

const defaultForm = { type: 'visit' as const, title: '', date: new Date().toISOString().split('T')[0], notes: '' };

const recordIcons: Record<string, { icon: typeof Stethoscope; bg: string; color: string }> = {
  visit: { icon: Stethoscope, bg: 'bg-primary-100', color: 'text-primary-600' },
  lab: { icon: FlaskConical, bg: 'bg-success-100', color: 'text-success-600' },
  note: { icon: FileText, bg: 'bg-warning-100', color: 'text-warning-600' },
};

export default function Records() {
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ ...defaultForm });

  useEffect(() => { fetchData() }, []);

  const fetchData = async () => {
    const r = await api.getRecords();
    setRecords(r);
  };

  const filtered = records.filter(r =>
    r.title.toLowerCase().includes(search.toLowerCase()) ||
    r.notes.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createRecord({ ...form, createdAt: new Date().toISOString() } as any);
      toast({ title: 'Record added', variant: 'success' });
      setShowModal(false);
      setForm({ ...defaultForm, date: new Date().toISOString().split('T')[0] });
      fetchData();
    } catch {
      toast({ title: 'Error', description: 'Failed to save record', variant: 'danger' });
    }
  };

  const remove = async (id: string) => {
    await api.deleteRecord(id);
    setRecords(records.filter(r => r.id !== id));
    toast({ title: 'Record deleted', variant: 'success' });
  };

  const getIcon = (type: string) => {
    const cfg = recordIcons[type] || recordIcons.note;
    const Icon = cfg.icon;
    return (
      <div className={`w-10 h-10 ${cfg.bg} rounded-lg flex items-center justify-center ${cfg.color}`}>
        <Icon className="w-5 h-5" />
      </div>
    );
  };

  return (
    <AppLayout title="Health Records" subtitle="Your visit history, notes, and lab reports">
      <div className="flex items-center justify-between mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search records..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary ml-4">
          <Plus className="w-4 h-4" /> Add Record
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((r, i) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            layout
            className="card p-5 space-y-3 card-hover"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                {getIcon(r.type)}
                <div>
                  <h3 className="font-semibold text-slate-900">{r.title}</h3>
                  <p className="text-sm text-slate-500">
                    {new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
              </div>
              <button onClick={() => remove(r.id)} className="p-1.5 text-slate-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 border-t border-slate-100 pt-2 whitespace-pre-wrap">{r.notes}</p>
            <div className="text-xs text-slate-400">
              <span className={`badge ${r.type === 'visit' ? 'badge-info' : r.type === 'lab' ? 'badge-success' : 'badge-warning'}`}>
                {r.type}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500 text-lg">No records found</p>
          <button onClick={() => setShowModal(true)} className="btn-primary mt-4">
            <Plus className="w-4 h-4" /> Add your first record
          </button>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 max-w-lg w-full"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Add Health Record</h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Type</label>
                <select className="input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as any })}>
                  <option value="visit">Visit</option>
                  <option value="lab">Lab Report</option>
                  <option value="note">Note</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Title</label>
                <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required placeholder="e.g. Annual checkup" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Date</label>
                <input type="date" className="input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Notes</label>
                <textarea className="input min-h-24" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} required placeholder="Describe the visit, lab results, or notes..." />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Add Record</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AppLayout>
  );
}
