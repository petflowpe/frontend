import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Save,
  Cog,
  Calendar,
  Tag,
  Globe,
  FileText,
  MessageSquare,
  MapPin,
  Plug,
  Plus,
  Trash2,
  Palette,
} from 'lucide-react';
import { AppearanceSettings } from './settings/AppearanceSettings';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Switch } from './ui/switch';
import { ChatAutomationConfig } from './ChatAutomationConfig';
import { GoogleMapsConfig } from './admin/GoogleMapsConfig';
import { CalendarSettings } from './settings/CalendarSettings';
import { OperationsSettings } from './settings/OperationsSettings';
import { PortalSettings } from './settings/PortalSettings';
import { TagsSettings } from './settings/TagsSettings';
import { ConsentsSettings } from './settings/ConsentsSettings';
import { apiClient } from '../utils/api/client';
import { toast } from 'sonner';

export type SettingsSectionId =
  | 'operations'
  | 'calendar'
  | 'tags'
  | 'portal'
  | 'templates'
  | 'automation'
  | 'googlemaps'
  | 'integrations'
  | 'appearance';

interface SettingsProps {
  currentUser?: { companyId?: number; id?: string; role?: string } | null;
  initialSection?: SettingsSectionId;
}

const STORAGE_KEY_TEMPLATES = 'petflow_settings_templates';
const STORAGE_KEY_INTEGRATIONS = 'petflow_settings_integrations';

const DEFAULT_TEMPLATES = [
  {
    id: '1',
    name: 'Consentimiento de Grooming Estándar',
    type: 'consent',
    content:
      'Yo, {cliente_nombre}, autorizo a {empresa_nombre} a realizar los servicios de estética y baño solicitados para mi mascota {mascota_nombre}. Declaro que la mascota cuenta con sus vacunas al día.',
  },
  {
    id: '2',
    name: 'Consentimiento de Anestesia / Sedación',
    type: 'medical',
    content:
      'Autorizo al equipo veterinario a realizar la sedación necesaria para el procedimiento de {mascota_nombre}, habiendo sido informado de los riesgos.',
  },
  {
    id: '3',
    name: 'Recordatorio de Cita (WhatsApp)',
    type: 'message',
    content:
      'Hola {cliente_nombre} 🐾 Te recordamos tu cita para {mascota_nombre} el {fecha} a las {hora}. ¡Te esperamos!',
  },
];

const DEFAULT_INTEGRATIONS = {
  stripe: { enabled: false, publicKey: '', secretKey: '' },
  mailgun: { enabled: false, domain: '', apiKey: '' },
  twilio: { enabled: false, accountSid: '', authToken: '', phoneNumber: '' },
};

const NAV_GROUPS: {
  group: string;
  items: {
    id: SettingsSectionId;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}[] = [
  {
    group: 'Operación diaria',
    items: [
      {
        id: 'operations',
        label: 'Operaciones',
        desc: 'Reglas de atención, flota y flujos',
        icon: Cog,
      },
      {
        id: 'calendar',
        label: 'Calendario y Citas',
        desc: 'Bloques, duración y disponibilidad',
        icon: Calendar,
      },
      {
        id: 'tags',
        label: 'Etiquetas',
        desc: 'Mascotas, clientes, avisos y bloqueos',
        icon: Tag,
      },
    ],
  },
  {
    group: 'Canales y clientes',
    items: [
      {
        id: 'portal',
        label: 'Portal de Reservas',
        desc: 'Enlace público, reservas y Turnstile',
        icon: Globe,
      },
      {
        id: 'templates',
        label: 'Plantillas y Consentimientos',
        desc: 'Textos legales y mensajes rápidos',
        icon: FileText,
      },
      {
        id: 'automation',
        label: 'Respuestas Automáticas',
        desc: 'Mensajes automáticos de chat/WhatsApp',
        icon: MessageSquare,
      },
    ],
  },
  {
    group: 'Integraciones',
    items: [
      {
        id: 'googlemaps',
        label: 'Google Maps',
        desc: 'Rutas, mapas y geolocalización',
        icon: MapPin,
      },
      {
        id: 'integrations',
        label: 'Pasarelas y Mensajería',
        desc: 'Pagos online, SMTP/Mailgun y SMS',
        icon: Plug,
      },
    ],
  },
  {
    group: 'Experiencia',
    items: [
      {
        id: 'appearance',
        label: 'Apariencia',
        desc: 'Tema, paleta, densidad y efectos',
        icon: Palette,
      },
    ],
  },
];

export function Settings({ currentUser, initialSection = 'operations' }: SettingsProps) {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>(initialSection);

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

  const resolvedCompanyId = currentUser?.companyId ?? 1;
  const [templates, setTemplates] = useState<typeof DEFAULT_TEMPLATES>(DEFAULT_TEMPLATES);
  const [integrations, setIntegrations] = useState<typeof DEFAULT_INTEGRATIONS>(DEFAULT_INTEGRATIONS);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [tplRes, intRes] = await Promise.all([
          apiClient.get<{ data?: { config?: { items?: typeof DEFAULT_TEMPLATES } } }>(
            `/companies/${resolvedCompanyId}/config/templates`
          ),
          apiClient.get<{ data?: { config?: Partial<typeof DEFAULT_INTEGRATIONS> } }>(
            `/companies/${resolvedCompanyId}/config/integrations`
          ),
        ]);
        if (cancelled) return;
        const tplItems = tplRes?.data?.config?.items;
        if (Array.isArray(tplItems) && tplItems.length > 0) {
          setTemplates(tplItems);
        }
        const intCfg = intRes?.data?.config;
        if (intCfg && typeof intCfg === 'object') {
          setIntegrations({
            stripe: { ...DEFAULT_INTEGRATIONS.stripe, ...(intCfg.stripe || {}) },
            mailgun: { ...DEFAULT_INTEGRATIONS.mailgun, ...(intCfg.mailgun || {}) },
            twilio: { ...DEFAULT_INTEGRATIONS.twilio, ...(intCfg.twilio || {}) },
          });
        }
      } catch {
        /* fallback a defaults */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [resolvedCompanyId]);

  const handleAddTemplate = () => {
    setTemplates((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        name: 'Nueva Plantilla',
        type: 'consent',
        content: 'Contenido de la plantilla...',
      },
    ]);
  };

  const handleSaveTemplates = async () => {
    try {
      await apiClient.put(`/companies/${resolvedCompanyId}/config/templates`, { items: templates });
      toast.success('Plantillas y consentimientos guardados en BD');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudieron guardar las plantillas');
    }
  };

  const handleSaveIntegrations = async () => {
    try {
      const res = await apiClient.put<{ data?: { config?: Partial<typeof DEFAULT_INTEGRATIONS> } }>(
        `/companies/${resolvedCompanyId}/config/integrations`,
        integrations
      );
      const updated = res?.data?.config;
      if (updated && typeof updated === 'object') {
        setIntegrations({
          stripe: { ...DEFAULT_INTEGRATIONS.stripe, ...(updated.stripe || {}) },
          mailgun: { ...DEFAULT_INTEGRATIONS.mailgun, ...(updated.mailgun || {}) },
          twilio: { ...DEFAULT_INTEGRATIONS.twilio, ...(updated.twilio || {}) },
        });
      }
      toast.success('Integraciones guardadas de forma segura en BD');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudieron guardar las integraciones');
    }
  };

  const companyId = currentUser?.companyId ?? 1;

  return (
    <div className="vf-page animate-fade-in max-w-7xl mx-auto">
      <div className="border-b border-border pb-4">
        <p className="text-sm text-muted-foreground max-w-2xl">
          Operación diaria, etiquetas, portal, integraciones y preferencias de cuenta
        </p>
      </div>

      <div
        className="w-full"
        style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-start' }}
      >
        {/* Sidebar lateral agrupado */}
        <aside
          className="space-y-5"
          style={{ flex: '0 0 260px', maxWidth: '100%' }}
        >
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1.5">
              <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {grp.group}
              </div>
              <div className="space-y-1">
                {grp.items.map((item) => {
                  const IconComp = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition flex items-start gap-3 ${
                        active
                          ? 'bg-primary/15 border-primary/40 text-foreground shadow-xs'
                          : 'bg-card/60 border-border/40 hover:bg-muted/60 text-foreground'
                      }`}
                    >
                      <IconComp
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          active ? 'text-primary' : 'text-muted-foreground'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold leading-tight">{item.label}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {item.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        {/* Panel de contenido */}
        <div style={{ flex: '1 1 560px', minWidth: 0, width: '100%' }}>
          {activeSection === 'appearance' && <AppearanceSettings />}

          {activeSection === 'operations' && (
            <OperationsSettings companyId={currentUser?.companyId ?? null} />
          )}

          {activeSection === 'calendar' && <CalendarSettings companyId={companyId} />}

          {activeSection === 'tags' && <TagsSettings companyId={currentUser?.companyId ?? null} />}

          {activeSection === 'portal' && (
            <PortalSettings companyId={currentUser?.companyId ?? null} />
          )}

          {activeSection === 'automation' && <ChatAutomationConfig />}

          {activeSection === 'googlemaps' && <GoogleMapsConfig companyId={resolvedCompanyId} />}

          {activeSection === 'templates' && (
            <ConsentsSettings companyId={resolvedCompanyId} />
          )}

          {activeSection === 'integrations' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    <Plug className="w-5 h-5 text-blue-600" />
                    Pasarelas y Mensajería
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Credenciales de cobros online, correo transaccional y notificaciones SMS.
                  </p>
                </div>
                <Button onClick={handleSaveIntegrations}>
                  <Save className="w-4 h-4 mr-2" />
                  Guardar cambios
                </Button>
              </div>

              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm">Stripe (Pagos con tarjeta)</h3>
                    <p className="text-xs text-muted-foreground">Cobros en línea desde el portal</p>
                  </div>
                  <Switch
                    checked={integrations.stripe.enabled}
                    onCheckedChange={(v) =>
                      setIntegrations({ ...integrations, stripe: { ...integrations.stripe, enabled: v } })
                    }
                  />
                </div>
                {integrations.stripe.enabled && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <div className="space-y-1">
                      <Label>Clave Pública</Label>
                      <Input
                        value={integrations.stripe.publicKey}
                        onChange={(e) =>
                          setIntegrations({
                            ...integrations,
                            stripe: { ...integrations.stripe, publicKey: e.target.value },
                          })
                        }
                        placeholder="pk_live_..."
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Clave Secreta</Label>
                      <Input
                        type="password"
                        value={integrations.stripe.secretKey}
                        onChange={(e) =>
                          setIntegrations({
                            ...integrations,
                            stripe: { ...integrations.stripe, secretKey: e.target.value },
                          })
                        }
                        placeholder="sk_live_..."
                      />
                    </div>
                  </div>
                )}
              </Card>

              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm">Mailgun (Email transaccional)</h3>
                    <p className="text-xs text-muted-foreground">Envío de comprobantes y recordatorios</p>
                  </div>
                  <Switch
                    checked={integrations.mailgun.enabled}
                    onCheckedChange={(v) =>
                      setIntegrations({ ...integrations, mailgun: { ...integrations.mailgun, enabled: v } })
                    }
                  />
                </div>
                {integrations.mailgun.enabled && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <div className="space-y-1">
                      <Label>Dominio</Label>
                      <Input
                        value={integrations.mailgun.domain}
                        onChange={(e) =>
                          setIntegrations({
                            ...integrations,
                            mailgun: { ...integrations.mailgun, domain: e.target.value },
                          })
                        }
                        placeholder="mg.tudominio.pe"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>API Key</Label>
                      <Input
                        type="password"
                        value={integrations.mailgun.apiKey}
                        onChange={(e) =>
                          setIntegrations({
                            ...integrations,
                            mailgun: { ...integrations.mailgun, apiKey: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                )}
              </Card>

              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm">Twilio (SMS / WhatsApp API)</h3>
                    <p className="text-xs text-muted-foreground">Notificaciones automáticas a clientes</p>
                  </div>
                  <Switch
                    checked={integrations.twilio.enabled}
                    onCheckedChange={(v) =>
                      setIntegrations({ ...integrations, twilio: { ...integrations.twilio, enabled: v } })
                    }
                  />
                </div>
                {integrations.twilio.enabled && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                    <div className="space-y-1">
                      <Label>Account SID</Label>
                      <Input
                        value={integrations.twilio.accountSid}
                        onChange={(e) =>
                          setIntegrations({
                            ...integrations,
                            twilio: { ...integrations.twilio, accountSid: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Auth Token</Label>
                      <Input
                        type="password"
                        value={integrations.twilio.authToken}
                        onChange={(e) =>
                          setIntegrations({
                            ...integrations,
                            twilio: { ...integrations.twilio, authToken: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Teléfono emisor</Label>
                      <Input
                        value={integrations.twilio.phoneNumber}
                        onChange={(e) =>
                          setIntegrations({
                            ...integrations,
                            twilio: { ...integrations.twilio, phoneNumber: e.target.value },
                          })
                        }
                        placeholder="+51999999999"
                      />
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
