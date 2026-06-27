import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Plus, Search, Trash2, X, Calendar, Clock, Brain, ExternalLink, RefreshCw,
  User, Stethoscope, ChevronDown
} from 'lucide-react';
import { api } from '../services/api';
import { Appointment, AISummary } from '../types';
import { toast } from '../components/ui/toaster';
import AppLayout from '../components/AppLayout';
import { doctors, Doctor } from '../data/doctors';

interface AppointmentForm {
  patientName: string;
  doctorName: string;
  date: string;
  time: string;
  title: string;
  notes: string;
  status: 'upcoming' | 'completed' | 'cancelled';
}

const defaultForm: AppointmentForm = {
  patientName: '', doctorName: '', date: '', time: '', title: '', notes: '', status: 'upcoming',
};

const specialties = [...new Set(doctors.map(d => d.specialty))];

export default function Appointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<AppointmentForm>({ ...defaultForm });
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [summaries, setSummaries] = useState<Record<string, AISummary>>({});
  const [doctorSearch, setDoctorSearch] = useState('');
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);

  useEffect(() => { fetchData() }, []);

  const fetchData = async () => {
    const r = await api.getAppointments();
    setAppointments(r);
  };

  const filtered = appointments.filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    a.doctorName.toLowerCase().includes(search.toLowerCase()) ||
    a.patientName.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.updateAppointment(editId, form);
        toast({ title: 'Appointment updated', variant: 'success' });
      } else {
        await api.createAppointment({ ...form, createdAt: new Date().toISOString() } as any);
        toast({ title: 'Appointment created', variant: 'success' });
      }
      setShowModal(false);
      setEditId(null);
      setForm({ ...defaultForm });
      fetchData();
    } catch {
      toast({ title: 'Error', description: 'Failed to save appointment', variant: 'danger' });
    }
  };

  const startEdit = (appt: Appointment) => {
    setForm({
      patientName: appt.patientName, doctorName: appt.doctorName,
      date: appt.date, time: appt.time, title: appt.title,
      notes: appt.notes, status: appt.status,
    });
    setEditId(appt.id);
    setShowModal(true);
  };

  const remove = async (id: string) => {
    await api.deleteAppointment(id);
    setAppointments(appointments.filter(a => a.id !== id));
    toast({ title: 'Appointment deleted', variant: 'success' });
  };

  const generateSummary = async (appt: Appointment) => {
    setGeneratingId(appt.id);
    try {
      const summary = await api.generateAISummary(appt);
      setSummaries(prev => ({ ...prev, [appt.id]: summary }));
      toast({ title: 'AI Summary generated', variant: 'success' });
    } catch {
      toast({ title: 'Error', description: 'Failed to generate summary', variant: 'danger' });
    }
    setGeneratingId(null);
  };

  const getCalendarLink = (appt: Appointment) => {
    const start = `${appt.date.replace(/-/g, '')}T${appt.time.replace(/:/g, '')}00`;
    const endHour = parseInt(appt.time.split(':')[0]) + 1;
    const endTime = appt.time.replace(/^\d+/, String(endHour).padStart(2, '0'));
    const end = `${appt.date.replace(/-/g, '')}T${endTime.replace(/:/g, '')}00`;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: appt.title,
      dates: `${start}/${end}`,
      details: `Doctor: ${appt.doctorName}\nPatient: ${appt.patientName}\nNotes: ${appt.notes}`,
      location: '',
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  const getDoctorInfo = (name: string): Doctor | undefined =>
    doctors.find(d => d.name === name);

  const filteredDoctors = doctors.filter(d =>
    d.name.toLowerCase().includes(doctorSearch.toLowerCase()) ||
    d.specialty.toLowerCase().includes(doctorSearch.toLowerCase())
  );

  const groupedDoctors = specialties.map(s => ({
    specialty: s,
    doctors: filteredDoctors.filter(d => d.specialty === s),
  })).filter(g => g.doctors.length > 0);

  return (
    <AppLayout title="Appointments" subtitle="Manage your appointments">
      <div className="flex items-center justify-between mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search appointments..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={() => { setShowModal(true); setEditId(null); setForm({ ...defaultForm }); }} className="btn-primary ml-4 shadow-lg shadow-primary-200">
          <Plus className="w-4 h-4" /> New Appointment
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((appt, i) => {
          const doc = getDoctorInfo(appt.doctorName);
          return (
            <motion.div
              key={appt.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              layout
              className="group relative bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-xl hover:shadow-slate-200/50 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary-50/50 to-transparent rounded-bl-full -z-0" />
              <div className="relative z-10 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                      style={{ backgroundColor: (doc?.color || '#2563EB') + '15' }}
                    >
                      {doc?.icon || <Stethoscope className="w-5 h-5" style={{ color: doc?.color || '#2563EB' }} />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 truncate">{appt.title}</h3>
                      <p className="text-xs text-slate-500 truncate">{appt.doctorName}</p>
                    </div>
                  </div>
                  <select
                    value={appt.status}
                    onChange={async (e) => {
                      await api.updateAppointment(appt.id, { status: e.target.value as any });
                      fetchData();
                      toast({ title: 'Status updated', variant: 'success' });
                    }}
                    className="ml-2 text-xs rounded-full px-2.5 py-1 border font-medium cursor-pointer appearance-none bg-white"
                    style={{
                      borderColor: appt.status === 'upcoming' ? '#22C55E' : appt.status === 'completed' ? '#3B82F6' : '#F59E0B',
                      color: appt.status === 'upcoming' ? '#15803D' : appt.status === 'completed' ? '#1D4ED8' : '#B45309',
                      backgroundColor: appt.status === 'upcoming' ? '#F0FDF4' : appt.status === 'completed' ? '#EFF6FF' : '#FFFBEB',
                    }}
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(appt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {appt.time}
                  </div>
                  {appt.patientName && (
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      {appt.patientName}
                    </div>
                  )}
                </div>

                {appt.notes && (
                  <p className="text-sm text-slate-600 line-clamp-2 bg-slate-50 rounded-xl p-3 leading-relaxed">
                    {appt.notes}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <button onClick={() => startEdit(appt)} className="btn-secondary text-xs flex-1 justify-center h-8 rounded-xl">Edit</button>
                  <a href={getCalendarLink(appt)} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs flex-1 justify-center h-8 rounded-xl">
                    <ExternalLink className="w-3 h-3" /> Calendar
                  </a>
                  <button
                    onClick={() => generateSummary(appt)}
                    disabled={generatingId === appt.id}
                    className="btn-primary text-xs flex-1 justify-center h-8 rounded-xl shadow-sm"
                  >
                    {generatingId === appt.id ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <Brain className="w-3 h-3" />
                    )}
                    AI
                  </button>
                  <button onClick={() => remove(appt.id)} className="btn-danger text-xs justify-center h-8 w-8 rounded-xl !px-0">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {summaries[appt.id] && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="bg-gradient-to-br from-primary-50 to-blue-50 rounded-xl p-4 text-sm border border-primary-100"
                  >
                    <div className="flex items-center gap-1.5 text-primary-600 font-medium mb-1.5 text-xs">
                      <Brain className="w-3.5 h-3.5" /> AI Summary
                    </div>
                    <p className="text-slate-700 text-sm leading-relaxed">{summaries[appt.id].summary}</p>
                  </motion.div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-20">
          <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-sm">
            <Calendar className="w-10 h-10 text-primary-400" />
          </div>
          <p className="text-slate-500 text-lg font-medium">No appointments found</p>
          <button onClick={() => { setShowModal(true); setForm({ ...defaultForm }); }} className="btn-primary mt-5 shadow-lg shadow-primary-200">
            <Plus className="w-4 h-4" /> Create your first appointment
          </button>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white rounded-3xl p-7 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{editId ? 'Edit Appointment' : 'New Appointment'}</h2>
                <p className="text-sm text-slate-500 mt-0.5">Fill in the details below</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Patient Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input className="input pl-9" value={form.patientName} onChange={e => setForm({ ...form, patientName: e.target.value })} required placeholder="Your name" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Title</label>
                  <div className="relative">
                    <Stethoscope className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input className="input pl-9" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required placeholder="Checkup" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 relative">
                <label className="text-sm font-medium text-slate-700">Doctor</label>
                <div className="relative">
                  <div className="absolute left-3 top-2.5 text-lg z-10">
                    {doctors.find(d => d.name === form.doctorName)?.icon || '🩺'}
                  </div>
                  <input
                    className="input pl-10 pr-10"
                    value={form.doctorName || doctorSearch}
                    onChange={e => {
                      setDoctorSearch(e.target.value);
                      setForm({ ...form, doctorName: '' });
                      setShowDoctorDropdown(true);
                    }}
                    onFocus={() => setShowDoctorDropdown(true)}
                    placeholder="Search or type doctor name..."
                    required
                  />
                  <ChevronDown className={`absolute right-3 top-2.5 w-4 h-4 text-slate-400 transition-transform ${showDoctorDropdown ? 'rotate-180' : ''}`} />
                </div>

                {showDoctorDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute z-20 top-full mt-1 left-0 right-0 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-72 overflow-y-auto"
                  >
                    {doctorSearch && (
                      <button
                        type="button"
                        className="w-full text-left px-4 py-3 text-sm text-primary-600 font-medium hover:bg-primary-50 border-b border-slate-100 flex items-center gap-2"
                        onClick={() => {
                          setForm({ ...form, doctorName: doctorSearch });
                          setShowDoctorDropdown(false);
                          setDoctorSearch('');
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" /> Use "{doctorSearch}"
                      </button>
                    )}
                    {groupedDoctors.map(group => (
                      <div key={group.specialty}>
                        <div className="px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider bg-slate-50 sticky top-0">
                          {group.specialty}
                        </div>
                        {group.doctors.map(doc => (
                          <button
                            key={doc.name}
                            type="button"
                            className={`w-full text-left px-4 py-3 text-sm hover:bg-slate-50 flex items-center gap-3 transition-colors ${form.doctorName === doc.name ? 'bg-primary-50' : ''}`}
                            onClick={() => {
                              setForm({ ...form, doctorName: doc.name });
                              setShowDoctorDropdown(false);
                              setDoctorSearch('');
                            }}
                          >
                            <span className="text-lg">{doc.icon}</span>
                            <div>
                              <span className="font-medium text-slate-900">{doc.name}</span>
                              <span className="text-slate-400 ml-2 text-xs">{doc.specialty}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    ))}
                    {filteredDoctors.length === 0 && (
                      <div className="px-4 py-8 text-center text-sm text-slate-400">
                        No doctors found matching "{doctorSearch}"
                      </div>
                    )}
                  </motion.div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Date</label>
                  <input type="date" className="input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Time</label>
                  <input type="time" className="input" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} required />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">Notes <span className="text-slate-400 font-normal">(optional)</span></label>
                <textarea
                  className="input min-h-24 resize-none rounded-xl"
                  value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })}
                  placeholder="Describe symptoms, concerns, or any notes for the doctor..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1 h-12 rounded-xl text-sm">Cancel</button>
                <button type="submit" className="btn-primary flex-[2] h-12 rounded-xl shadow-xl shadow-primary-200/60 text-sm font-semibold tracking-wide">
                  <Plus className="w-4 h-4" /> {editId ? 'Update Appointment' : 'Create Appointment'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AppLayout>
  );
}
