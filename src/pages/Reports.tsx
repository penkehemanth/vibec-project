import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Download, FileText, Printer, Sparkles, Brain } from 'lucide-react';
import { api } from '../services/api';
import { Appointment, Medication, AISummary } from '../types';
import { toast } from '../components/ui/toaster';
import AppLayout from '../components/AppLayout';

export default function Reports() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [summaries, setSummaries] = useState<AISummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [apps, meds] = await Promise.all([
          api.getAppointments(),
          api.getMedications(),
        ]);
        setAppointments(apps);
        setMedications(meds);

        const summs = await Promise.all(
          apps.slice(0, 5).map(a => api.getAISummary(a.id).catch(() => null))
        );
        setSummaries(summs.filter((s): s is AISummary => s !== null));
      } catch {
        // Offline/demo mode
      }
      setIsLoading(false);
    };
    fetchData();
  }, []);

  const completedAppointments = appointments.filter(a => a.status === 'completed');
  const upcomingAppointments = appointments.filter(a => a.status === 'upcoming');
  const avgCompliance = medications.length > 0
    ? Math.round(medications.reduce((sum, m) => sum + (m.compliance || 0), 0) / medications.length)
    : 0;

  const exportCSV = () => {
    const rows = [
      ['RK Health Report'],
      ['Generated:', new Date().toLocaleString()],
      [],
      ['Appointments'],
      ['ID', 'Title', 'Doctor', 'Patient', 'Date', 'Time', 'Status'],
      ...appointments.map(a => [a.id, a.title, a.doctorName, a.patientName, a.date, a.time, a.status]),
      [],
      ['Medications'],
      ['ID', 'Name', 'Dosage', 'Timing', 'Frequency', 'Phone', 'Start', 'End', 'Compliance%', 'Status'],
      ...medications.map(m => [
        m.id, m.medicineName, m.dosage,
        Array.isArray(m.timing) ? m.timing.join('; ') : m.timing,
        m.frequency, m.phone, m.startDate, m.endDate,
        m.compliance ?? 0, m.reminderStatus,
      ]),
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rk-health-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'CSV exported successfully', variant: 'success' });
  };

  const printReport = () => {
    window.print();
    toast({ title: 'Print dialog opened', variant: 'success' });
  };

  return (
    <AppLayout title="Health Reports" subtitle="Review and export your health data">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Sparkles className="w-4 h-4" />
          <span>Last updated: {new Date().toLocaleDateString()}</span>
        </div>
        <div className="flex gap-3">
          <button onClick={exportCSV} className="btn-primary">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button onClick={printReport} className="btn-secondary">
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>

      <div ref={reportRef} className="space-y-6" id="report-content">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Appointments', value: appointments.length, color: 'text-primary-600' },
            { label: 'Completed', value: completedAppointments.length, color: 'text-success-600' },
            { label: 'Active Medications', value: medications.length, color: 'text-secondary-600' },
            { label: 'Avg Compliance', value: `${avgCompliance}%`, color: 'text-warning-600' },
          ].map(stat => (
            <div key={stat.label} className="card p-4 text-center">
              <p className="text-sm text-slate-500">{stat.label}</p>
              <p className={`text-2xl font-bold mt-1 ${stat.color}`}>
                {isLoading ? <span className="inline-block w-8 h-6 bg-slate-200 rounded animate-pulse" /> : stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Appointment History</h2>
          {appointments.length === 0 ? (
            <p className="text-slate-500 text-center py-8">No appointments recorded</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Date</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Title</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Doctor</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Patient</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Time</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map(a => (
                    <tr key={a.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4 text-sm">{new Date(a.date).toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-sm font-medium">{a.title}</td>
                      <td className="py-3 px-4 text-sm">{a.doctorName}</td>
                      <td className="py-3 px-4 text-sm">{a.patientName || '-'}</td>
                      <td className="py-3 px-4 text-sm">{a.time}</td>
                      <td className="py-3 px-4">
                        <span className={`badge ${a.status === 'completed' ? 'badge-success' : a.status === 'upcoming' ? 'badge-info' : 'badge-warning'}`}>
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Medication History</h2>
          {medications.length === 0 ? (
            <p className="text-slate-500 text-center py-8">No medications recorded</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Name</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Dosage</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Frequency</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Start</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">End</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Compliance</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {medications.map(m => (
                    <tr key={m.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4 text-sm font-medium">{m.medicineName}</td>
                      <td className="py-3 px-4 text-sm">{m.dosage}</td>
                      <td className="py-3 px-4 text-sm">{m.frequency}</td>
                      <td className="py-3 px-4 text-sm">{new Date(m.startDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-sm">{new Date(m.endDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-sm">{m.compliance ?? 0}%</td>
                      <td className="py-3 px-4">
                        <span className={`badge ${m.reminderStatus === 'sent' ? 'badge-success' : m.reminderStatus === 'confirmed' ? 'badge-info' : 'badge-warning'}`}>
                          {m.reminderStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {summaries.length > 0 && (
          <div className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-slate-900">AI-Generated Summaries</h2>
            </div>
            <div className="space-y-4">
              {summaries.map(s => (
                <div key={s.id} className="bg-primary-50 rounded-lg p-4">
                  <div className="text-xs text-slate-400 mb-1">
                    Generated: {new Date(s.generatedAt).toLocaleString()}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{s.summary}</p>
                  {s.followUp && (
                    <div className="mt-3 pt-3 border-t border-primary-200">
                      <span className="text-xs font-medium text-primary-600">Follow-up:</span>
                      <p className="text-sm text-slate-600 mt-1">{s.followUp}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
