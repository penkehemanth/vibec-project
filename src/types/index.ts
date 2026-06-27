export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
}

export interface Appointment {
  id: string;
  patientName: string;
  doctorName: string;
  date: string;
  time: string;
  title: string;
  notes: string;
  status: 'upcoming' | 'completed' | 'cancelled';
  calendarEventId?: string;
  createdAt: string;
}

export interface Medication {
  id: string;
  medicineName: string;
  dosage: string;
  timing: string[];
  phone: string;
  frequency: string;
  startDate: string;
  endDate: string;
  reminderStatus: 'pending' | 'sent' | 'confirmed';
  compliance: number;
  createdAt: string;
}

export interface HealthRecord {
  id: string;
  type: 'visit' | 'lab' | 'note';
  title: string;
  date: string;
  notes: string;
  appointmentId?: string;
  createdAt: string;
}

export interface AISummary {
  id: string;
  appointmentId: string;
  summary: string;
  followUp?: string;
  medications?: string;
  generatedAt: string;
}

export interface Statistics {
  totalAppointments: number;
  upcomingAppointments: number;
  totalMedications: number;
  medicationCompliance: number;
  healthScore: number;
}