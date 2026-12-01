import { useState, useEffect, useCallback } from 'react';
import {
  Building,
  DollarSign,
  Globe,
  Shield,
  Save,
  Clock,
  Lock,
  Database,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import { Separator } from '../ui/separator';
import { toast } from 'sonner';
import { apiClient } from '../../utils/api/client';
import { getStoredCompanyId } from '../../utils/appointmentMappers';

function useCompanyConfigSection<T extends Record<string, unknown>>(
  section: string,
  defaults: T,
  companyId?: number | null
) {
  const cid = companyId ?? getStoredCompanyId() ?? 1;
  const [data, setData] = useState<T>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<{ data?: { config?: Partial<T> }; config?: Partial<T> }>(
        `/companies/${cid}/config/${section}`
      );
      const cfg = res?.data?.config ?? res?.config;
      if (cfg && typeof cfg === 'object') {
        setData({ ...defaults, ...cfg });
      }
    } catch {
      /* fallback defaults */
    } finally {
      setLoading(false);
    }
  }, [cid, section]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (successMessage: string) => {
    setSaving(true);
    try {
      await apiClient.put(`/companies/${cid}/config/${section}`, data);
      toast.success(successMessage);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar en el servidor');
    } finally {
      setSaving(false);
    }
  };

  return { data, setData, loading, saving, save };
}

const DEFAULT_BUSINESS = {
  commercialName: 'PetFlow Mobile Services',
  phone: '+51 987 654 321',
  email: 'contacto@petflow.pe',
  website: 'www.petflow.pe',
  description: 'Servicios profesionales de grooming y veterinaria móvil a domicilio',
  workStart: '08:00',
  workEnd: '18:00',
  serviceRadiusKm: 25,
  reminderHours: 24,
  autoConfirmation: true,
  emergencyServices: true,
  taxRate: 18,
  currency: 'PEN',
  travelFee: 10,
  emergencyFee: 30,
  holidayMultiplier: 1.5,
  paymentTerms: 0,
  discountNewClient: 10,
  discountLoyalClient: 15,
  discountMultiPet: 20,
};

export function CompanyBusinessPricingPanel({ companyId }: { companyId?: number | null } = {}) {
  const {
    data: business,
    setData: setBusiness,
    saving,
    save,
  } = useCompanyConfigSection('business_settings', DEFAULT_BUSINESS, companyId);

  const handleSave = () => save('Configuración de negocio y tarifas guardada en BD');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Building className="w-5 h-5 text-blue-600" />
            Negocio y Tarifas
          </h2>
          <p className="text-sm text-muted-foreground">
            Datos comerciales base, reglas de atención, impuestos (IGV) y políticas de precios.
          </p>
        </div>
        <Button onClick={handleSave}>
          <Save className="w-4 h-4 mr-2" />
          Guardar cambios
        </Button>
      </div>

      {/* Información comercial */}
      <Card className="p-6 space-y-4">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-600" />
          Operación Comercial Base
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          <div className="space-y-1.5">
            <Label>Nombre comercial</Label>
            <Input
              value={business.commercialName}
              onChange={(e) => setBusiness({ ...business, commercialName: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Teléfono de contacto</Label>
            <Input
              value={business.phone}
              onChange={(e) => setBusiness({ ...business, phone: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Email comercial</Label>
            <Input
              type="email"
              value={business.email}
              onChange={(e) => setBusiness({ ...business, email: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Sitio web</Label>
            <Input
              value={business.website}
              onChange={(e) => setBusiness({ ...business, website: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Horario inicio</Label>
            <Input
              type="time"
              value={business.workStart}
              onChange={(e) => setBusiness({ ...business, workStart: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Horario fin</Label>
            <Input
              type="time"
              value={business.workEnd}
              onChange={(e) => setBusiness({ ...business, workEnd: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Radio de cobertura (km)</Label>
            <Input
              type="number"
              min={1}
              value={business.serviceRadiusKm}
              onChange={(e) => setBusiness({ ...business, serviceRadiusKm: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Recordatorio previo (horas)</Label>
            <Input
              type="number"
              min={1}
              value={business.reminderHours}
              onChange={(e) => setBusiness({ ...business, reminderHours: Number(e.target.value) })}
            />
          </div>
          <div style={{ gridColumn: '1 / -1' }} className="space-y-1.5">
            <Label>Descripción del negocio</Label>
            <Textarea
              rows={2}
              value={business.description}
              onChange={(e) => setBusiness({ ...business, description: e.target.value })}
            />
          </div>
        </div>
        <Separator />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Confirmación automática</p>
              <p className="text-xs text-muted-foreground">Confirmar reservas automáticamente al recibirlas</p>
            </div>
            <Switch
              checked={business.autoConfirmation}
              onCheckedChange={(v) => setBusiness({ ...business, autoConfirmation: v })}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Servicios de emergencia</p>
              <p className="text-xs text-muted-foreground">Permitir atención urgente fuera de horario</p>
            </div>
            <Switch
              checked={business.emergencyServices}
              onCheckedChange={(v) => setBusiness({ ...business, emergencyServices: v })}
            />
          </div>
        </div>
      </Card>

      {/* Precios, IGV y Descuentos */}
      <Card className="p-6 space-y-4">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-emerald-600" />
          Moneda, Impuestos y Descuentos
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
          <div className="space-y-1.5">
            <Label>Moneda</Label>
            <select
              value={business.currency}
              onChange={(e) => setBusiness({ ...business, currency: e.target.value })}
              className="w-full h-10 px-3 rounded-md border bg-background text-sm"
            >
              <option value="PEN">Sol Peruano (S/)</option>
              <option value="USD">Dólar (USD)</option>
              <option value="EUR">Euro (€)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>IGV (%)</Label>
            <Input
              type="number"
              min={0}
              max={30}
              value={business.taxRate}
              onChange={(e) => setBusiness({ ...business, taxRate: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Plazo crédito por defecto (días)</Label>
            <Input
              type="number"
              min={0}
              value={business.paymentTerms}
              onChange={(e) => setBusiness({ ...business, paymentTerms: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Recargo traslado (S/)</Label>
            <Input
              type="number"
              min={0}
              value={business.travelFee}
              onChange={(e) => setBusiness({ ...business, travelFee: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Recargo emergencia (S/)</Label>
            <Input
              type="number"
              min={0}
              value={business.emergencyFee}
              onChange={(e) => setBusiness({ ...business, emergencyFee: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Multiplicador feriados (x)</Label>
            <Input
              type="number"
              step="0.1"
              min={1}
              value={business.holidayMultiplier}
              onChange={(e) => setBusiness({ ...business, holidayMultiplier: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Descuento cliente nuevo (%)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              value={business.discountNewClient}
              onChange={(e) => setBusiness({ ...business, discountNewClient: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Descuento cliente frecuente (%)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              value={business.discountLoyalClient}
              onChange={(e) => setBusiness({ ...business, discountLoyalClient: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Descuento multi-mascota (%)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              value={business.discountMultiPet}
              onChange={(e) => setBusiness({ ...business, discountMultiPet: Number(e.target.value) })}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}

const DEFAULT_SYSTEM = {
  language: 'es',
  timezone: 'America/Lima',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '24h',
  automaticBackup: true,
  dataRetentionDays: 365,
  auditLogsEnabled: true,
};

export function CompanySystemPanel({ companyId }: { companyId?: number | null } = {}) {
  const {
    data: sys,
    setData: setSys,
    saving,
    save,
  } = useCompanyConfigSection('system_settings', DEFAULT_SYSTEM, companyId);

  const handleSave = () => save('Configuración del sistema guardada en BD');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-600" />
            Sistema y Respaldos
          </h2>
          <p className="text-sm text-muted-foreground">
            Configuración regional, formatos y políticas de respaldo de la empresa.
          </p>
        </div>
        <Button onClick={handleSave}>
          <Save className="w-4 h-4 mr-2" />
          Guardar cambios
        </Button>
      </div>

      <Card className="p-6 space-y-5">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          <div className="space-y-1.5">
            <Label>Idioma predeterminado</Label>
            <select
              value={sys.language}
              onChange={(e) => setSys({ ...sys, language: e.target.value })}
              className="w-full h-10 px-3 rounded-md border bg-background text-sm"
            >
              <option value="es">Español (Perú / LATAM)</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Zona horaria</Label>
            <select
              value={sys.timezone}
              onChange={(e) => setSys({ ...sys, timezone: e.target.value })}
              className="w-full h-10 px-3 rounded-md border bg-background text-sm"
            >
              <option value="America/Lima">Lima (GMT-5)</option>
              <option value="America/Bogota">Bogotá (GMT-5)</option>
              <option value="America/Mexico_City">Ciudad de México (GMT-6)</option>
              <option value="America/Santiago">Santiago (GMT-4)</option>
              <option value="Europe/Madrid">Madrid (GMT+1)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Formato de fecha</Label>
            <select
              value={sys.dateFormat}
              onChange={(e) => setSys({ ...sys, dateFormat: e.target.value })}
              className="w-full h-10 px-3 rounded-md border bg-background text-sm"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY (25/11/2026)</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (2026-11-25)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY (11/25/2026)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Formato de hora</Label>
            <select
              value={sys.timeFormat}
              onChange={(e) => setSys({ ...sys, timeFormat: e.target.value })}
              className="w-full h-10 px-3 rounded-md border bg-background text-sm"
            >
              <option value="24h">24 horas (14:30)</option>
              <option value="12h">12 horas (2:30 PM)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Retención de registros y backups (días)</Label>
            <Input
              type="number"
              min={30}
              value={sys.dataRetentionDays}
              onChange={(e) => setSys({ ...sys, dataRetentionDays: Number(e.target.value) })}
            />
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border p-3.5">
            <div className="flex items-start gap-3">
              <Database className="w-4 h-4 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium">Respaldo automático diario</p>
                <p className="text-xs text-muted-foreground">
                  Ejecuta copia diaria de base de datos y documentos privados SUNAT.
                </p>
              </div>
            </div>
            <Switch
              checked={sys.automaticBackup}
              onCheckedChange={(v) => setSys({ ...sys, automaticBackup: v })}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3.5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium">Registro de auditoría</p>
                <p className="text-xs text-muted-foreground">
                  Guarda trazabilidad de cambios críticos en caja, facturación y etiquetas.
                </p>
              </div>
            </div>
            <Switch
              checked={sys.auditLogsEnabled}
              onCheckedChange={(v) => setSys({ ...sys, auditLogsEnabled: v })}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}

const DEFAULT_SECURITY = {
  sessionTimeoutMinutes: 60,
  maxLoginAttempts: 5,
  requireStrongPassword: true,
  twoFactorRecommended: false,
  ipRestrictionEnabled: false,
  forcePasswordRotationDays: 0,
};

export function CompanySecurityPanel({ companyId }: { companyId?: number | null } = {}) {
  const {
    data: sec,
    setData: setSec,
    saving,
    save,
  } = useCompanyConfigSection('security_settings', DEFAULT_SECURITY, companyId);

  const handleSave = () => save('Políticas de seguridad guardadas en BD');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Shield className="w-5 h-5 text-red-600" />
            Seguridad Corporativa
          </h2>
          <p className="text-sm text-muted-foreground">
            Control de sesiones, políticas de contraseñas y protección de accesos.
          </p>
        </div>
        <Button onClick={handleSave}>
          <Save className="w-4 h-4 mr-2" />
          Guardar cambios
        </Button>
      </div>

      <Card className="p-6 space-y-5">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
          <div className="space-y-1.5">
            <Label>Expiración de sesión (min)</Label>
            <Input
              type="number"
              min={15}
              value={sec.sessionTimeoutMinutes}
              onChange={(e) => setSec({ ...sec, sessionTimeoutMinutes: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Intentos fallidos antes de bloqueo</Label>
            <Input
              type="number"
              min={3}
              max={20}
              value={sec.maxLoginAttempts}
              onChange={(e) => setSec({ ...sec, maxLoginAttempts: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Rotación de clave (días, 0 = sin vencimiento)</Label>
            <Input
              type="number"
              min={0}
              value={sec.forcePasswordRotationDays}
              onChange={(e) => setSec({ ...sec, forcePasswordRotationDays: Number(e.target.value) })}
            />
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border p-3.5">
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-slate-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium">Exigir contraseñas seguras</p>
                <p className="text-xs text-muted-foreground">
                  Mínimo 8 caracteres con mayúsculas, minúsculas y números.
                </p>
              </div>
            </div>
            <Switch
              checked={sec.requireStrongPassword}
              onCheckedChange={(v) => setSec({ ...sec, requireStrongPassword: v })}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3.5">
            <div>
              <p className="text-sm font-medium">Autenticación de dos factores (2FA)</p>
              <p className="text-xs text-muted-foreground">
                Solicitar verificación adicional para administradores.
              </p>
            </div>
            <Switch
              checked={sec.twoFactorRecommended}
              onCheckedChange={(v) => setSec({ ...sec, twoFactorRecommended: v })}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3.5">
            <div>
              <p className="text-sm font-medium">Restricción por IP permitida</p>
              <p className="text-xs text-muted-foreground">
                Habilitar lista blanca de IPs por usuario en Gestión de Usuarios.
              </p>
            </div>
            <Switch
              checked={sec.ipRestrictionEnabled}
              onCheckedChange={(v) => setSec({ ...sec, ipRestrictionEnabled: v })}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
