export interface Doctor {
  name: string;
  specialty: string;
  icon: string;
  color: string;
}

export const doctors: Doctor[] = [
  { name: 'Dr. Arjun Mehta', specialty: 'General Physician', icon: '🩺', color: '#2563EB' },
  { name: 'Dr. Priya Sharma', specialty: 'Dentist', icon: '🦷', color: '#0EA5E9' },
  { name: 'Dr. Rahul Verma', specialty: 'Cardiologist', icon: '❤️', color: '#EF4444' },
  { name: 'Dr. Sneha Patel', specialty: 'Dermatologist', icon: '🧴', color: '#F59E0B' },
  { name: 'Dr. Vikram Singh', specialty: 'Orthopedic', icon: '🦴', color: '#22C55E' },
  { name: 'Dr. Ananya Gupta', specialty: 'Pediatrician', icon: '👶', color: '#EC4899' },
  { name: 'Dr. Amit Kumar', specialty: 'Neurologist', icon: '🧠', color: '#8B5CF6' },
  { name: 'Dr. Neha Joshi', specialty: 'Gynecologist', icon: '👩‍⚕️', color: '#F43F5E' },
  { name: 'Dr. Deepak Rao', specialty: 'Ophthalmologist', icon: '👁️', color: '#14B8A6' },
  { name: 'Dr. Kavita Reddy', specialty: 'ENT Specialist', icon: '👂', color: '#06B6D4' },
  { name: 'Dr. Suresh Nair', specialty: 'Psychiatrist', icon: '💚', color: '#10B981' },
  { name: 'Dr. Meera Iyer', specialty: 'Endocrinologist', icon: '⚡', color: '#D946EF' },
  { name: 'Dr. Rajesh Khanna', specialty: 'Pulmonologist', icon: '🫁', color: '#0284C7' },
  { name: 'Dr. Pooja Desai', specialty: 'Rheumatologist', icon: '🦵', color: '#7C3AED' },
  { name: 'Dr. Aniket Bose', specialty: 'Gastroenterologist', icon: '🫃', color: '#059669' },
];
