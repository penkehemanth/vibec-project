import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Pill, Activity, Sparkles, TrendingUp, Brain, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Appointment, Medication, Statistics, AISummary } from '../types';
import AppLayout from '../components/AppLayout';

const statCards = [
  { label: 'Total Appointments', key: 'totalAppointments' as const, icon: Calendar, color: '#2563EB', bg: '#EFF6FF' },
  { label: 'Upcoming', key: 'upcomingAppointments' as const, icon: TrendingUp, color: '#0EA5E9', bg: '#F0F9FF' },
  { label: 'Medications', key: 'totalMedications' as const, icon: Pill, color: '#22C55E', bg: '#F0FDF4' },
  { label: 'Compliance', key: 'medicationCompliance' as const, icon: Activity, color: '#F59E0B', bg: '#FFFBEB' },
];

export default function Dashboard() {
  const [stats, setStats] = useState<Statistics>({
    totalAppointments: 0, upcomingAppointments: 0, totalMedications: 0, medicationCompliance: 0, healthScore: 0
  });
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [upcomingMeds, setUpcomingMeds] = useState<Medication[]>([]);
  const [recentSummaries, setRecentSummaries] = useState<AISummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [appointments, medications] = await Promise.all([
          api.getAppointments(),
          api.getMedications(),
        ]);

        const upcoming = appointments.filter(a => a.status === 'upcoming');
        const avgCompliance = medications.length > 0
          ? Math.round(medications.reduce((sum, m) => sum + (m.compliance || 0), 0) / medications.length)
          : 0;

        setStats({
          totalAppointments: appointments.length,
          upcomingAppointments: upcoming.length,
          totalMedications: medications.length,
          medicationCompliance: avgCompliance,
          healthScore: Math.min(100, Math.round((avgCompliance + (upcoming.length > 0 ? 50 : 20)) / 1.5)),
        });
        setTodayAppointments(upcoming.slice(0, 3));
        setUpcomingMeds(medications.slice(0, 3));

        if (appointments.length > 0) {
          const summaries = await Promise.all(
            appointments.slice(0, 3).map(a => api.getAISummary(a.id).catch(() => null))
          );
          setRecentSummaries(summaries.filter((s): s is AISummary => s !== null));
        }
      } catch {
        // offline mode
      }
      setIsLoading(false);
    };
    fetchData();
  }, []);

  const healthColor = stats.healthScore > 70 ? '#22C55E' : stats.healthScore > 40 ? '#F59E0B' : '#EF4444';
  const healthLabel = stats.healthScore > 70 ? 'Good condition' : stats.healthScore > 40 ? 'Needs attention' : 'Consult a doctor';

  return (
    <AppLayout title="Dashboard" subtitle={`Welcome back, ${user?.name || 'User'}`}>
      <div className="space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat, i) => (
            <motion.div
              key={stat.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="relative bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-lg hover:shadow-slate-200/50 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden group cursor-pointer"
              onClick={() => navigate(stat.key === 'totalAppointments' || stat.key === 'upcomingAppointments' ? '/appointments' : '/medications')}
            >
              <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-5 group-hover:opacity-10 transition-opacity" style={{ backgroundColor: stat.color, transform: 'translate(30%, -30%)' }} />
              <div className="relative flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 font-medium">{stat.label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1.5">
                    {isLoading ? (
                      <span className="inline-block w-10 h-7 bg-slate-200 rounded-lg animate-pulse" />
                    ) : stat.key === 'medicationCompliance' ? (
                      `${stats[stat.key]}%`
                    ) : (
                      stats[stat.key]
                    )}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: stat.bg }}>
                  <stat.icon className="w-6 h-6" style={{ color: stat.color }} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Appointments & Medications */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-semibold text-slate-900">Today's Appointments</h2>
                <Link to="/appointments" className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1">
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : todayAppointments.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-14 h-14 bg-gradient-to-br from-primary-50 to-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Calendar className="w-7 h-7 text-primary-400" />
                  </div>
                  <p className="text-slate-500 font-medium">No appointments today</p>
                  <Link to="/appointments" className="text-primary-600 text-sm font-medium mt-2 inline-block hover:underline">
                    Schedule one now
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayAppointments.map(appt => (
                    <div key={appt.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-50 to-white rounded-xl border border-slate-100 hover:border-primary-100 hover:shadow-sm transition-all">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                          <Calendar className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 text-sm">{appt.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{appt.time} - {appt.doctorName}</p>
                        </div>
                      </div>
                      <span className="badge badge-info">Today</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-semibold text-slate-900">Upcoming Medications</h2>
                <Link to="/medications" className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1">
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : upcomingMeds.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-14 h-14 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Pill className="w-7 h-7 text-green-400" />
                  </div>
                  <p className="text-slate-500 font-medium">No medications scheduled</p>
                  <Link to="/medications" className="text-primary-600 text-sm font-medium mt-2 inline-block hover:underline">
                    Add a medication
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingMeds.map(med => (
                    <div key={med.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-50 to-white rounded-xl border border-slate-100 hover:border-green-100 hover:shadow-sm transition-all">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                          <Pill className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 text-sm">{med.medicineName}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{med.dosage} - {Array.isArray(med.timing) ? med.timing.join(', ') : med.timing}</p>
                        </div>
                      </div>
                      <span className={`badge ${med.reminderStatus === 'sent' ? 'badge-success' : med.reminderStatus === 'confirmed' ? 'badge-info' : 'badge-warning'}`}>
                        {med.reminderStatus}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {recentSummaries.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 p-6">
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-9 h-9 bg-purple-100 rounded-xl flex items-center justify-center">
                    <Brain className="w-5 h-5 text-purple-600" />
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">Recent AI Summaries</h2>
                </div>
                <div className="space-y-3">
                  {recentSummaries.map(s => (
                    <div key={s.id} className="p-4 bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl border border-purple-100">
                      <p className="text-sm text-slate-700 line-clamp-2 leading-relaxed">{s.summary}</p>
                      <p className="text-xs text-slate-400 mt-2 font-medium">{new Date(s.generatedAt).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Health Score & Quick Actions */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center">
              <h2 className="text-lg font-semibold text-slate-900 mb-5">Health Score</h2>
              {isLoading ? (
                <div className="w-36 h-36 mx-auto rounded-full bg-slate-100 animate-pulse" />
              ) : (
                <>
                  <div className="relative w-36 h-36 mx-auto">
                    <svg className="w-36 h-36 -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" stroke="#F1F5F9" strokeWidth="8" fill="none" />
                      <circle
                        cx="50" cy="50" r="42"
                        stroke={healthColor}
                        strokeWidth="8" fill="none"
                        strokeDasharray={264}
                        strokeDashoffset={264 - (264 * stats.healthScore) / 100}
                        className="transition-all duration-1000 ease-out"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center flex-col">
                      <span className="text-3xl font-bold text-slate-900">{stats.healthScore}</span>
                      <span className="text-[10px] text-slate-400 font-medium mt-0.5">out of 100</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 mt-4">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: healthColor }} />
                    <p className="text-sm text-slate-500 font-medium">{healthLabel}</p>
                  </div>
                </>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
              <div className="space-y-2.5">
                <Link to="/appointments" className="btn-secondary w-full justify-start h-11 rounded-xl !px-4">
                  <Calendar className="w-4 h-4 text-primary-500" /> New Appointment
                </Link>
                <Link to="/medications" className="btn-secondary w-full justify-start h-11 rounded-xl !px-4">
                  <Pill className="w-4 h-4 text-green-500" /> Add Medication
                </Link>
                <Link to="/records" className="btn-secondary w-full justify-start h-11 rounded-xl !px-4">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Add Record
                </Link>
              </div>
            </div>

            <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-6 text-white">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center mb-4 backdrop-blur">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-lg mb-1">AI Health Assistant</h3>
              <p className="text-sm text-white/80 leading-relaxed mb-4">
                Generate AI-powered summaries of your visits and get personalized health insights.
              </p>
              <Link to="/appointments" className="inline-flex items-center gap-2 text-sm font-medium bg-white/20 hover:bg-white/30 rounded-xl px-4 py-2.5 transition-colors backdrop-blur">
                Try it now <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
