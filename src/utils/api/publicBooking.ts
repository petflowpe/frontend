import { apiClient } from './client';
import { getStoredCompanyId } from '../appointmentMappers';

let cachedPortalCompanyId: number | null = null;

/** Slug multi-tenant del portal (VITE_PUBLIC_BOOKING_SLUG o ?company=). */
export function getPublicBookingSlug(): string {
  const fromEnv = String(import.meta.env.VITE_PUBLIC_BOOKING_SLUG || '').trim().toLowerCase();
  if (fromEnv) return fromEnv;
  if (typeof window !== 'undefined') {
    const q = new URLSearchParams(window.location.search).get('company')?.trim().toLowerCase();
    if (q) return q;
  }
  // Fallback local/piloto: empresa configurada en BD con booking_slug=petflow
  if (import.meta.env.DEV) return 'petflow';
  return '';
}

function publicBookingBasePath(): string {
  const slug = getPublicBookingSlug();
  return slug ? `/public/booking/${encodeURIComponent(slug)}` : '/public/booking';
}

export interface PublicBookingService {
  id: string;
  code: string;
  name: string;
  description?: string;
  category: string;
  service_category: 'MovilVet' | 'Peluquería';
  price: number;
  duration: number;
}

export type SlotUnavailableReason =
  | 'fuera_horario'
  | 'cerrado'
  | 'ocupado'
  | 'sin_cobertura'
  | 'pasado';

export interface PublicTimeSlot {
  time: string;
  available: boolean;
  reason?: SlotUnavailableReason | string;
}

export interface AvailabilityResponse {
  date: string;
  slots: PublicTimeSlot[];
  coverage_note?: string | null;
  day_open?: boolean;
  working_window?: { start: string; end: string };
  closed_reason?: SlotUnavailableReason | string | null;
}

export const SLOT_REASON_LABELS: Record<string, string> = {
  fuera_horario: 'Fuera de horario',
  cerrado: 'Día cerrado',
  ocupado: 'Ocupado',
  sin_cobertura: 'Sin cobertura',
  pasado: 'Horario pasado',
};

export function getSlotReasonLabel(reason?: string | null): string {
  if (!reason) return 'No disponible';
  return SLOT_REASON_LABELS[reason] ?? reason;
}

export interface PublicBookingPayload {
  client: {
    tipo_documento: string;
    numero_documento: string;
    razon_social: string;
    telefono: string;
    email?: string;
    direccion: string;
    distrito: string;
    provincia?: string;
    departamento?: string;
  };
  pet: {
    name: string;
    species: 'Perro' | 'Gato' | 'Otro';
    breed?: string;
    age?: number;
    weight?: number;
  };
  appointment: {
    service_type: string;
    service_name: string;
    service_category: 'MovilVet' | 'Peluquería';
    service_id?: number;
    date: string;
    time: string;
    duration: number;
    price: number;
    payment_method?: string;
    notes?: string;
  };
  /** Honeypot anti-bot: siempre vacío */
  website?: string;
  /** Token Cloudflare Turnstile (si está habilitado en backend) */
  turnstile_token?: string;
  cf_turnstile_response?: string;
}

export interface PortalSettings {
  guest_booking_enabled: boolean;
  registered_only: boolean;
  require_advance: boolean;
  advance_type: 'percent' | 'fixed';
  advance_value: number;
  payment_mode: 'simulated' | 'gateway';
  auto_confirm_on_advance: boolean;
  new_clients_require_approval: boolean;
}

export interface PortalBookingConfig {
  company_id: number;
  booking_slug?: string | null;
  company_name?: string | null;
  working_hours?: Record<string, { open: boolean; start: string; end: string }> | null;
  portal_settings: PortalSettings;
  turnstile_site_key?: string | null;
  turnstile_required?: boolean;
}

export interface PublicTrackingData {
  code: string;
  status: string;
  status_label: string;
  verified?: boolean;
  service: { name: string; price: number | null };
  pet: { name?: string; breed?: string; species?: string };
  schedule: { date?: string; time?: string; address?: string | null; district?: string };
  driver?: { name: string; vehicle?: string; phone?: string | null } | null;
}

function unwrapData<T>(res: { data?: T } & T): T {
  if (res && typeof res === 'object' && 'data' in res && res.data !== undefined) {
    return res.data as T;
  }
  return res as T;
}

/** Empresa del portal público (config backend o sesión staff). */
export async function getPortalCompanyId(hint?: number | null): Promise<number> {
  if (hint != null && Number.isInteger(hint) && hint > 0) return hint;
  const stored = getStoredCompanyId();
  if (stored) return stored;
  if (cachedPortalCompanyId) return cachedPortalCompanyId;
  try {
    const res = await apiClient.getPublic<{ data?: { company_id?: number }; company_id?: number }>(
      `${publicBookingBasePath()}/config`
    );
    const id = res?.data?.company_id ?? res?.company_id;
    if (id != null && Number.isInteger(id) && id > 0) {
      cachedPortalCompanyId = id;
      return id;
    }
  } catch {
    // fallback abajo
  }
  const envId = Number(import.meta.env.VITE_PUBLIC_COMPANY_ID || 0);
  if (Number.isInteger(envId) && envId > 0) return envId;
  // Legacy PE single-tenant: empresa 1. Preferir VITE_PUBLIC_BOOKING_SLUG en multi-tenant.
  if (import.meta.env.DEV) {
    console.warn(
      '[booking] Sin slug/config de empresa; usando company_id=1. Define VITE_PUBLIC_BOOKING_SLUG.'
    );
  }
  return 1;
}

export async function fetchPortalBookingConfig(): Promise<PortalBookingConfig> {
  const res = await apiClient.getPublic<{ data?: PortalBookingConfig }>(
    `${publicBookingBasePath()}/config`
  );
  const data = unwrapData(res);
  return {
    company_id: data?.company_id ?? 1,
    booking_slug: data?.booking_slug ?? null,
    company_name: data?.company_name ?? null,
    turnstile_site_key: data?.turnstile_site_key ?? null,
    turnstile_required: !!data?.turnstile_required,
    working_hours: data?.working_hours ?? null,
    portal_settings: {
      guest_booking_enabled: false,
      registered_only: true,
      require_advance: true,
      advance_type: 'percent',
      advance_value: 30,
      payment_mode: 'simulated',
      auto_confirm_on_advance: true,
      new_clients_require_approval: true,
      ...(data?.portal_settings ?? {}),
    },
  };
}

export function calculatePortalAdvance(totalPrice: number, settings: PortalSettings): number {
  if (!settings.require_advance) return 0;
  const value = Number(settings.advance_value) || 0;
  if (settings.advance_type === 'fixed') {
    return Math.round(Math.min(value, totalPrice) * 100) / 100;
  }
  return Math.round(totalPrice * (value / 100) * 100) / 100;
}

export function mapPortalPaymentMethod(method: string): string {
  const map: Record<string, string> = {
    card: 'Tarjeta',
    yape: 'Yape',
    plin: 'Plin',
    cash: 'Efectivo',
  };
  return map[method] ?? 'Tarjeta';
}

export async function payAppointmentAdvance(
  appointmentId: string | number,
  payload: { payment_method: string; reference?: string }
): Promise<any> {
  return apiClient.post(`/appointments/${appointmentId}/pay-advance`, payload);
}

export async function fetchPublicBookingServices(): Promise<PublicBookingService[]> {
  const res = await apiClient.getPublic<{ success?: boolean; data?: PublicBookingService[] }>(
    `${publicBookingBasePath()}/services`
  );
  return unwrapData(res) ?? [];
}

export async function fetchAvailability(
  params: {
    date: string;
    district?: string;
    duration?: number;
    vehicle_id?: number | string;
    exclude_appointment_id?: number | string;
    company_id?: number;
  },
  options?: { public?: boolean }
): Promise<AvailabilityResponse> {
  const query = {
    date: params.date,
    ...(params.district ? { district: params.district } : {}),
    ...(params.duration ? { duration: params.duration } : {}),
    ...(params.vehicle_id ? { vehicle_id: params.vehicle_id } : {}),
    ...(params.exclude_appointment_id ? { exclude_appointment_id: params.exclude_appointment_id } : {}),
    ...(params.company_id ? { company_id: params.company_id } : {}),
  };

  const usePublic = options?.public ?? false;
  const path = usePublic ? `${publicBookingBasePath()}/availability` : '/booking/availability';

  const res = usePublic
    ? await apiClient.getPublic<{ success?: boolean; data?: AvailabilityResponse }>(path, query)
    : await apiClient.get<{ success?: boolean; data?: AvailabilityResponse }>(path, query);

  const data = unwrapData(res);
  return {
    date: data?.date ?? params.date,
    slots: data?.slots ?? [],
    coverage_note: data?.coverage_note ?? null,
    day_open: data?.day_open,
    working_window: data?.working_window,
    closed_reason: data?.closed_reason ?? null,
  };
}

export async function fetchPublicAvailability(
  date: string,
  district?: string,
  duration?: number
): Promise<AvailabilityResponse> {
  return fetchAvailability({ date, district, duration }, { public: true });
}

/** Disponibilidad unificada para módulos staff (misma API que portal). */
export async function fetchStaffAvailability(
  params: {
    date: string;
    district?: string;
    duration?: number;
    vehicle_id?: number | string;
    exclude_appointment_id?: number | string;
    company_id?: number;
  }
): Promise<AvailabilityResponse> {
  const companyId = params.company_id ?? getStoredCompanyId() ?? undefined;
  return fetchAvailability({ ...params, company_id: companyId });
}

export async function submitPublicBooking(
  payload: PublicBookingPayload
): Promise<{ tracking_code: string; appointment_id: number }> {
  const res = await apiClient.postPublic<{
    success?: boolean;
    data?: { tracking_code: string; appointment_id: number };
    message?: string;
  }>(publicBookingBasePath(), {
    ...payload,
    website: '',
  });

  const data = unwrapData(res);
  if (!data?.tracking_code) {
    throw new Error((res as { message?: string }).message || 'No se pudo crear la reserva');
  }
  return data;
}

export async function fetchPublicTracking(
  code: string,
  options?: { phone?: string; otp?: string }
): Promise<PublicTrackingData> {
  const normalized = encodeURIComponent(code.trim().toUpperCase());
  const phone = options?.phone?.trim();
  const otp = options?.otp?.trim();
  const query: Record<string, string> = {};
  if (phone) query.phone = phone;
  if (otp) query.otp = otp;
  const res = await apiClient.getPublic<{ success?: boolean; data?: PublicTrackingData }>(
    `${publicBookingBasePath()}/track/${normalized}`,
    Object.keys(query).length ? query : undefined
  );
  const data = unwrapData(res);
  if (!data?.code) {
    throw new Error('Reserva no encontrada');
  }
  return data;
}

export async function requestTrackingOtp(code: string): Promise<{ sent?: boolean; hint?: string; channel?: string }> {
  const normalized = encodeURIComponent(code.trim().toUpperCase());
  const res = await apiClient.postPublic<{
    success?: boolean;
    data?: { sent?: boolean; hint?: string; channel?: string };
  }>(`${publicBookingBasePath()}/track/${normalized}/otp`, {});
  return unwrapData(res) ?? { sent: true };
}

export function mapPetTypeToSpecies(petType: string): 'Perro' | 'Gato' | 'Otro' {
  if (petType === 'dog' || petType === 'Perro') return 'Perro';
  if (petType === 'cat' || petType === 'Gato') return 'Gato';
  return 'Otro';
}

export function formatDateForApi(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
