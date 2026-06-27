import { Appointment, Medication, HealthRecord, AISummary } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE || '';
const USE_LOCAL = !API_BASE || API_BASE.includes('YOUR_SCRIPT_ID');

class LocalStorageStore {
  private get<T>(key: string): T[] {
    try {
      return JSON.parse(localStorage.getItem(`rk_${key}`) || '[]');
    } catch { return []; }
  }

  private set<T>(key: string, data: T[]): void {
    localStorage.setItem(`rk_${key}`, JSON.stringify(data));
  }

  private genId(): string {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  getAppointments(): Appointment[] { return this.get<Appointment>('appointments'); }

  createAppointment(data: Omit<Appointment, 'id'>): Appointment {
    const items = this.getAppointments();
    const item: Appointment = { id: this.genId(), ...data } as Appointment;
    items.push(item);
    this.set('appointments', items);
    return item;
  }

  updateAppointment(id: string, data: Partial<Appointment>): Appointment {
    const items = this.getAppointments();
    const idx = items.findIndex(i => i.id === id);
    if (idx === -1) throw new Error('Not found');
    items[idx] = { ...items[idx], ...data };
    this.set('appointments', items);
    return items[idx];
  }

  deleteAppointment(id: string): void {
    this.set('appointments', this.getAppointments().filter(i => i.id !== id));
  }

  getMedications(): Medication[] { return this.get<Medication>('medications'); }

  createMedication(data: Omit<Medication, 'id'>): Medication {
    const items = this.getMedications();
    const item: Medication = { id: this.genId(), ...data } as Medication;
    items.push(item);
    this.set('medications', items);
    return item;
  }

  updateMedication(id: string, data: Partial<Medication>): Medication {
    const items = this.getMedications();
    const idx = items.findIndex(i => i.id === id);
    if (idx === -1) throw new Error('Not found');
    items[idx] = { ...items[idx], ...data };
    this.set('medications', items);
    return items[idx];
  }

  deleteMedication(id: string): void {
    this.set('medications', this.getMedications().filter(i => i.id !== id));
  }

  getRecords(): HealthRecord[] { return this.get<HealthRecord>('records'); }

  createRecord(data: Omit<HealthRecord, 'id'>): HealthRecord {
    const items = this.getRecords();
    const item: HealthRecord = { id: this.genId(), ...data } as HealthRecord;
    items.push(item);
    this.set('records', items);
    return item;
  }

  deleteRecord(id: string): void {
    this.set('records', this.getRecords().filter(i => i.id !== id));
  }

  getSummaries(): AISummary[] { return this.get<AISummary>('summaries'); }

  getSummaryByAppointment(appointmentId: string): AISummary | null {
    return this.getSummaries().find(s => s.appointmentId === appointmentId) || null;
  }

  generateSummary(appointment: Appointment): AISummary {
    const summaries = this.getSummaries();
    const summary: AISummary = {
      id: this.genId(),
      appointmentId: appointment.id,
      summary: `📋 Visit Summary for ${appointment.patientName || 'Patient'}\n\nDr. ${appointment.doctorName} consultation on ${new Date(appointment.date).toLocaleDateString()} at ${appointment.time}.\n\n${appointment.notes ? `Notes: ${appointment.notes}` : 'No specific notes recorded.'}\n\n💊 Follow your prescribed medications as directed. Schedule a follow-up if symptoms persist.`,
      followUp: `Schedule a follow-up with Dr. ${appointment.doctorName} within 2 weeks if symptoms persist. Maintain a healthy lifestyle and monitor your vitals regularly.`,
      medications: 'Take all prescribed medications as directed. Do not skip doses.',
      generatedAt: new Date().toISOString(),
    };
    summaries.push(summary);
    this.set('summaries', summaries);
    return summary;
  }

  sendSMS(phone: string, message: string): any {
    console.log(`[SMS Simulated] To: ${phone}, Message: ${message}`);
    return { success: true, sid: 'SM' + this.genId() };
  }
}

class RemoteApi {
  async request(_endpoint: string, data?: any) {
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: _endpoint, ...data }),
    });
    return response.json();
  }

  async getAppointments(): Promise<Appointment[]> {
    const res = await this.request('appointments');
    return res.data || [];
  }
  async createAppointment(data: Omit<Appointment, 'id'>): Promise<Appointment> {
    const res = await this.request('appointment', data);
    return res.data;
  }
  async updateAppointment(id: string, data: Partial<Appointment>): Promise<Appointment> {
    const res = await this.request('appointment', { id, ...data });
    return res.data;
  }
  async deleteAppointment(id: string): Promise<void> {
    await this.request('delete', { sheet: 'appointments', id });
  }
  async getMedications(): Promise<Medication[]> {
    const res = await this.request('medications');
    return res.data || [];
  }
  async createMedication(data: Omit<Medication, 'id'>): Promise<Medication> {
    const res = await this.request('medication', data);
    return res.data;
  }
  async updateMedication(id: string, data: Partial<Medication>): Promise<Medication> {
    const res = await this.request('medication', { id, ...data });
    return res.data;
  }
  async deleteMedication(id: string): Promise<void> {
    await this.request('delete', { sheet: 'medications', id });
  }
  async getRecords(): Promise<HealthRecord[]> {
    const res = await this.request('records');
    return res.data || [];
  }
  async createRecord(data: Omit<HealthRecord, 'id'>): Promise<HealthRecord> {
    const res = await this.request('record', data);
    return res.data;
  }
  async deleteRecord(id: string): Promise<void> {
    await this.request('delete', { sheet: 'records', id });
  }
  async getAISummary(appointmentId: string): Promise<AISummary | null> {
    const res = await this.request('get-summary', { appointmentId });
    return res.data || null;
  }
  async generateAISummary(appointment: Appointment): Promise<AISummary> {
    const res = await this.request('generate-summary', { appointment });
    return res.data;
  }
  async sendSMS(phone: string, message: string): Promise<any> {
    return this.request('send-sms', { phone, message });
  }
}

class ApiService {
  private local = new LocalStorageStore();
  private remote = new RemoteApi();

  async getAppointments(): Promise<Appointment[]> {
    if (USE_LOCAL) return this.local.getAppointments();
    try { return await this.remote.getAppointments(); } catch { return this.local.getAppointments(); }
  }

  async createAppointment(data: Omit<Appointment, 'id'>): Promise<Appointment> {
    if (USE_LOCAL) return this.local.createAppointment(data);
    try { return await this.remote.createAppointment(data); } catch { return this.local.createAppointment(data); }
  }

  async updateAppointment(id: string, data: Partial<Appointment>): Promise<Appointment> {
    if (USE_LOCAL) return this.local.updateAppointment(id, data);
    try { return await this.remote.updateAppointment(id, data); } catch { return this.local.updateAppointment(id, data); }
  }

  async deleteAppointment(id: string): Promise<void> {
    if (USE_LOCAL) return this.local.deleteAppointment(id);
    try { await this.remote.deleteAppointment(id); } catch { this.local.deleteAppointment(id); }
  }

  async getMedications(): Promise<Medication[]> {
    if (USE_LOCAL) return this.local.getMedications();
    try { return await this.remote.getMedications(); } catch { return this.local.getMedications(); }
  }

  async createMedication(data: Omit<Medication, 'id'>): Promise<Medication> {
    if (USE_LOCAL) return this.local.createMedication(data);
    try { return await this.remote.createMedication(data); } catch { return this.local.createMedication(data); }
  }

  async updateMedication(id: string, data: Partial<Medication>): Promise<Medication> {
    if (USE_LOCAL) return this.local.updateMedication(id, data);
    try { return await this.remote.updateMedication(id, data); } catch { return this.local.updateMedication(id, data); }
  }

  async deleteMedication(id: string): Promise<void> {
    if (USE_LOCAL) return this.local.deleteMedication(id);
    try { await this.remote.deleteMedication(id); } catch { this.local.deleteMedication(id); }
  }

  async getRecords(): Promise<HealthRecord[]> {
    if (USE_LOCAL) return this.local.getRecords();
    try { return await this.remote.getRecords(); } catch { return this.local.getRecords(); }
  }

  async createRecord(data: Omit<HealthRecord, 'id'>): Promise<HealthRecord> {
    if (USE_LOCAL) return this.local.createRecord(data);
    try { return await this.remote.createRecord(data); } catch { return this.local.createRecord(data); }
  }

  async deleteRecord(id: string): Promise<void> {
    if (USE_LOCAL) return this.local.deleteRecord(id);
    try { await this.remote.deleteRecord(id); } catch { this.local.deleteRecord(id); }
  }

  async getAISummary(appointmentId: string): Promise<AISummary | null> {
    if (USE_LOCAL) return this.local.getSummaryByAppointment(appointmentId);
    try { return await this.remote.getAISummary(appointmentId); } catch { return this.local.getSummaryByAppointment(appointmentId); }
  }

  async generateAISummary(appointment: Appointment): Promise<AISummary> {
    if (USE_LOCAL) return this.local.generateSummary(appointment);
    try { return await this.remote.generateAISummary(appointment); } catch { return this.local.generateSummary(appointment); }
  }

  async sendSMS(phone: string, message: string): Promise<any> {
    if (USE_LOCAL) return this.local.sendSMS(phone, message);
    try { return await this.remote.sendSMS(phone, message); } catch { return this.local.sendSMS(phone, message); }
  }
}

export const api = new ApiService();
