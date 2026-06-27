import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Trash2, X, Pill, Clock, Send, Phone } from 'lucide-react';
import { api } from '../services/api';
import { Medication } from '../types';
import { toast } from '../components/ui/toaster';
import AppLayout from '../components/AppLayout';

interface MedicationForm {
  medicineName: string;
  dosage: string;
  timing: string;
  phone: string;
  frequency: string;
  startDate: string;
  endDate: string;
  reminderStatus: 'pending' | 'sent' | 'confirmed';
  compliance: number;
}

const defaultForm: MedicationForm = {
  medicineName: '', dosage: '', timing: '', phone: '',
  frequency: 'daily', startDate: '', endDate: '',
  reminderStatus: 'pending', compliance: 0,
};

export default function Medications() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<MedicationForm>({ ...defaultForm });
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => { fetchData() }, []);

  const fetchData = async () => {
    const r = await api.getMedications();
    setMedications(r);
  };

  const filtered = medications.filter(m =>
    m.medicineName.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.updateMedication(editId, { ...form, createdAt: new Date().toISOString() } as any);
        toast({ title: 'Medication updated', variant: 'success' });
      } else {
        await api.createMedication({ ...form, createdAt: new Date().toISOString() } as any);
        toast({ title: 'Medication added', variant: 'success' });
      }
      setShowModal(false);
      setEditId(null);
      setForm({ ...defaultForm });
      fetchData();
    } catch {
      toast({ title: 'Error', description: 'Failed to save medication', variant: 'danger' });
    }
  };

  const startEdit = (m: Medication) => {
    setForm({
      medicineName: m.medicineName, dosage: m.dosage,
      timing: Array.isArray(m.timing) ? m.timing[0] || '' : m.timing,
      phone: m.phone, frequency: m.frequency,
      startDate: m.startDate, endDate: m.endDate,
      reminderStatus: m.reminderStatus, compliance: m.compliance,
    });
    setEditId(m.id);
    setShowModal(true);
  };

  const remove = async (id: string) => {
    await api.deleteMedication(id);
    setMedications(medications.filter(m => m.id !== id));
    toast({ title: 'Medication deleted', variant: 'success' });
  };

  const sendReminder = async (m: Medication) => {
    setSendingId(m.id);
    try {
      await api.sendSMS(m.phone, `RK Health Reminder: Time to take ${m.medicineName} (${m.dosage}). Stay healthy!`);
      await api.updateMedication(m.id, { reminderStatus: 'sent' });
      toast({ title: 'SMS reminder sent', variant: 'success' });
      fetchData();
    } catch {
      toast({ title: 'Failed to send', description: 'Check phone number or Twilio config', variant: 'danger' });
    }
    setSendingId(null);
  };

  const updateCompliance = async (m: Medication, value: number) => {
    const newCompliance = Math.min(100, Math.max(0, value));
    await api.updateMedication(m.id, { compliance: newCompliance } as any);
    fetchData();
    toast({ title: `Compliance updated to ${newCompliance}%`, variant: 'success' });
  };

  return (
    <AppLayout title="Medications" subtitle="Track your medicines and reminders">
      <div className="flex items-center justify-between mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search medications..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={() => { setShowModal(true); setEditId(null); setForm({ ...defaultForm }); }} className="btn-primary ml-4">
          <Plus className="w-4 h-4" /> Add Medication
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(m => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} layout className="card p-5 space-y-3 card-hover">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                  <Pill className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">{m.medicineName}</h3>
                  <p className="text-sm text-slate-500">{m.dosage}</p>
                </div>
              </div>
              <span className={`badge ${m.reminderStatus === 'sent' ? 'badge-success' : m.reminderStatus === 'confirmed' ? 'badge-info' : 'badge-warning'}`}>
                {m.reminderStatus}
              </span>
            </div>

            <div className="text-sm text-slate-600 space-y-1">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                {Array.isArray(m.timing) ? m.timing.join(', ') : m.timing}
              </div>
              <div>Frequency: <span className="font-medium">{m.frequency}</span></div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-400" />
                <span dir="ltr">{m.phone}</span>
              </div>
              <div className="text-xs text-slate-400">
                {new Date(m.startDate).toLocaleDateString()} - {new Date(m.endDate).toLocaleDateString()}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Compliance</span>
                <span>{m.compliance}%</span>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => updateCompliance(m, m.compliance - 10)}
                  className="px-2 py-0.5 text-xs rounded bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  -10%
                </button>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${m.compliance}%`,
                      backgroundColor: m.compliance > 70 ? '#22C55E' : m.compliance > 40 ? '#F59E0B' : '#EF4444',
                    }}
                  />
                </div>
                <button
                  onClick={() => updateCompliance(m, m.compliance + 10)}
                  className="px-2 py-0.5 text-xs rounded bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  +10%
                </button>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button onClick={() => startEdit(m)} className="btn-secondary text-xs flex-1 justify-center">Edit</button>
              <button
                onClick={() => sendReminder(m)}
                disabled={sendingId === m.id}
                className="btn-primary text-xs flex-1 justify-center"
              >
                {sendingId === m.id ? (
                  <span className="animate-spin">...</span>
                ) : (
                  <><Send className="w-3 h-3" /> SMS</>
                )}
              </button>
            </div>
            <button onClick={() => remove(m.id)} className="btn-danger text-xs w-full justify-center">
              <Trash2 className="w-3 h-3" /> Delete
            </button>
          </motion.div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Pill className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500 text-lg">No medications found</p>
          <button onClick={() => { setShowModal(true); setForm({ ...defaultForm }); }} className="btn-primary mt-4">
            <Plus className="w-4 h-4" /> Add your first medication
          </button>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{editId ? 'Edit Medication' : 'New Medication'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Medicine Name</label>
                <input className="input" value={form.medicineName} onChange={e => setForm({ ...form, medicineName: e.target.value })} required placeholder="e.g. Amoxicillin" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Dosage</label>
                <input className="input" value={form.dosage} onChange={e => setForm({ ...form, dosage: e.target.value })} required placeholder="e.g. 500mg" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">Timing</label>
                  <input type="time" className="input" value={form.timing} onChange={e => setForm({ ...form, timing: e.target.value })} required />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">Frequency</label>
                  <select className="input" value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })}>
                    <option value="daily">Daily</option>
                    <option value="twice">Twice Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Phone Number (for SMS reminders)</label>
                <input type="tel" className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required placeholder="+1234567890" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">Start Date</label>
                  <input type="date" className="input" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} required />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">End Date</label>
                  <input type="date" className="input" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} required />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">{editId ? 'Update' : 'Add'} Medication</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AppLayout>
  );
}
