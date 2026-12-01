import { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Clock,
  Save,
  Edit,
  Loader2,
  MapPin,
  Briefcase,
  Globe,
  Shield,
  Truck,
} from 'lucide-react';
import { BranchesConfigModal } from './users/BranchesConfigModal';
import { CompanyOnboardingWizard } from './onboarding/CompanyOnboardingWizard';
import {
  CompanyBusinessPricingPanel,
  CompanySystemPanel,
  CompanySecurityPanel,
} from './company/CompanyBusinessSystemPanels';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from './ui/dialog';
import { useCompanies, type Company, type WorkingHours } from '../hooks/useCompanies';
import { isSuperAdmin, type CurrentUserLike } from '../utils/permissions';
import { toast } from 'sonner';

interface CompanyManagementProps {
  currentUser?: CurrentUserLike | null;
}

const DAY_LABELS: Record<string, string> = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
  saturday: 'Sábado',
  sunday: 'Domingo',
};

export function CompanyManagement({ currentUser = null }: CompanyManagementProps) {
  const canCreateCompany = isSuperAdmin(currentUser);
  const {
    companies,
    loading,
    refresh,
    createCompany,
    updateCompany,
    getWorkingHours,
    saveWorkingHours,
    DEFAULT_WORKING_HOURS,
  } = useCompanies();

  const [showForm, setShowForm] = useState(false);
  const [activeSection, setActiveSection] = useState<'companies' | 'business' | 'system' | 'security'>('companies');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [showHours, setShowHours] = useState<Company | null>(null);
  const [hoursLoading, setHoursLoading] = useState(false);
  const [branchesTarget, setBranchesTarget] = useState<Company | null>(null);
  const [workingHours, setWorkingHours] = useState<WorkingHours>({ ...DEFAULT_WORKING_HOURS });
  const [formData, setFormData] = useState<Partial<Company>>({
    razon_social: '',
    nombre_comercial: '',
    booking_slug: '',
    ruc: '',
    direccion: '',
    ubigeo: '150101',
    distrito: '',
    provincia: '',
    departamento: '',
    telefono: '',
    email: '',
    web: '',
    usuario_sol: '',
    clave_sol: '',
    activo: true,
  });
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setShowOnboarding(true);
  };

  const openEdit = (c: Company) => {
    setEditingCompany(c);
    setFormData({
      razon_social: c.razon_social,
      nombre_comercial: c.nombre_comercial ?? '',
      booking_slug: c.booking_slug ?? '',
      ruc: c.ruc,
      direccion: c.direccion ?? '',
      ubigeo: (c as any).ubigeo ?? '150101',
      distrito: c.distrito ?? '',
      provincia: c.provincia ?? '',
      departamento: c.departamento ?? '',
      telefono: c.telefono ?? '',
      email: c.email ?? '',
      web: (c as any).web ?? '',
      usuario_sol: '',
      clave_sol: '',
      activo: c.activo ?? true,
    });
    setShowForm(true);
  };

  const handleSaveCompany = async () => {
    if (!formData.ruc || !formData.razon_social || !formData.direccion || !formData.email) {
      toast.error('Completa RUC, razón social, dirección y email');
      return;
    }
    if (!formData.ubigeo || formData.ubigeo.length !== 6) {
      toast.error('Ubigeo debe tener 6 caracteres');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        distrito: formData.distrito || formData.distrito,
        provincia: formData.provincia || 'Lima',
        departamento: formData.departamento || 'Lima',
        usuario_sol: formData.usuario_sol || (formData.ruc + 'MODDATOS'),
        clave_sol: formData.clave_sol || 'moddatos',
      };
      if (editingCompany) {
        await updateCompany(editingCompany.id, payload as Partial<Company>);
      } else {
        await createCompany(payload as Partial<Company>);
      }
      setShowForm(false);
      refresh();
    } catch (e: any) {
      toast.error(e.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const openWorkingHours = async (c: Company) => {
    setShowHours(c);
    setHoursLoading(true);
    try {
      const wh = await getWorkingHours(c.id);
      setWorkingHours(wh);
    } catch {
      setWorkingHours({ ...DEFAULT_WORKING_HOURS });
    } finally {
      setHoursLoading(false);
    }
  };

  const handleSaveWorkingHours = async () => {
    if (!showHours) return;
    setSaving(true);
    try {
      await saveWorkingHours(showHours.id, workingHours);
      setShowHours(null);
    } catch (e: any) {
      toast.error(e.message || 'Error al guardar horarios');
    } finally {
      setSaving(false);
    }
  };

  const setDayHours = (day: string, field: 'open' | 'start' | 'end', value: boolean | string) => {
    setWorkingHours((prev) => ({
      ...prev,
      [day]: {
        ...(prev[day] || { open: true, start: '08:00', end: '18:00' }),
        [field]: value,
      },
    }));
  };

  const companyNavItems = [
    {
      id: 'companies' as const,
      label: canCreateCompany ? 'Empresas y Unidades' : 'Mi Empresa y Unidades',
      desc: 'Datos fiscales, RUC, unidades vehiculares y horarios',
      icon: Building2,
    },
    {
      id: 'business' as const,
      label: 'Negocio y Tarifas',
      desc: 'Operación comercial, IGV, moneda y descuentos',
      icon: Briefcase,
    },
    {
      id: 'system' as const,
      label: 'Sistema y Respaldos',
      desc: 'Idioma, zona horaria, formatos y backups',
      icon: Globe,
    },
    {
      id: 'security' as const,
      label: 'Seguridad',
      desc: 'Sesiones, contraseñas, 2FA y accesos',
      icon: Shield,
    },
  ];

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2.5">
            <Building2 className="h-7 w-7 text-blue-600" />
            {canCreateCompany ? 'Gestión de Empresas' : 'Mi Empresa'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Administra empresas, unidades vehiculares, reglas del negocio, sistema y seguridad corporativa.
          </p>
        </div>
        {canCreateCompany && activeSection === 'companies' && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Alta de empresa
          </Button>
        )}
      </div>

      <div
        className="w-full"
        style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-start' }}
      >
        {/* Sidebar interno */}
        <aside
          className="space-y-1.5"
          style={{ flex: '0 0 260px', maxWidth: '100%' }}
        >
          {companyNavItems.map((item) => {
            const IconComp = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full text-left px-3.5 py-3 rounded-xl border transition flex items-start gap-3 ${
                  active
                    ? 'bg-primary/15 border-primary/40 text-foreground shadow-xs'
                    : 'bg-card/60 border-border/40 hover:bg-muted/60 text-foreground'
                }`}
              >
                <IconComp
                  className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-primary' : 'text-muted-foreground'}`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-tight">{item.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{item.desc}</div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Contenido */}
        <div style={{ flex: '1 1 560px', minWidth: 0, width: '100%' }}>
          {activeSection === 'companies' && (
            <>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: canCreateCompany
                      ? 'repeat(auto-fill, minmax(340px, 1fr))'
                      : 'minmax(0, 680px)',
                    gap: '16px',
                    width: '100%',
                  }}
                >
                  {companies.length === 0 ? (
                    <Card className="p-6 text-center text-muted-foreground xl:col-span-2">
                      No hay empresas disponibles para tu cuenta.
                    </Card>
                  ) : companies.map((c) => (
                    <Card key={c.id} className="w-full p-5 border border-border/80 bg-card shadow-sm flex flex-col justify-between gap-4">
                      <div className="flex justify-between items-start gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-base truncate">{c.razon_social}</p>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                c.activo !== false
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              {c.activo !== false ? 'Activa' : 'Inactiva'}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground font-mono mt-0.5">RUC: {c.ruc}</p>
                          {c.booking_slug && (
                            <p className="text-xs text-cyan-700 dark:text-cyan-400 mt-1 font-mono">
                              Portal: /{c.booking_slug}
                            </p>
                          )}
                          {c.distrito && (
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {c.distrito}, {c.provincia}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-3 border-t border-border/60">
                        <Button variant="outline" size="sm" onClick={() => openEdit(c)}>
                          <Edit className="h-3.5 w-3.5 mr-1.5" />
                          Editar datos
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setBranchesTarget(c)}
                        >
                          <Truck className="h-3.5 w-3.5 mr-1.5 text-cyan-600" />
                          Unidades Vehiculares
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openWorkingHours(c)}
                        >
                          <Clock className="h-3.5 w-3.5 mr-1.5" />
                          Horarios
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}

          {activeSection === 'business' && (
            <CompanyBusinessPricingPanel companyId={currentUser?.companyId ?? companies[0]?.id ?? 1} />
          )}
          {activeSection === 'system' && (
            <CompanySystemPanel companyId={currentUser?.companyId ?? companies[0]?.id ?? 1} />
          )}
          {activeSection === 'security' && (
            <CompanySecurityPanel companyId={currentUser?.companyId ?? companies[0]?.id ?? 1} />
          )}
        </div>
      </div>

      <CompanyOnboardingWizard
        open={showOnboarding}
        onOpenChange={setShowOnboarding}
        onCompleted={(result) => {
          refresh();
          const steps = result.next_steps?.slice(0, 3)?.join(' · ');
          toast.message(
            `Listo: ${result.company?.razon_social || 'Empresa'} / admin ${result.admin?.email || ''}`,
            { description: steps || 'Configura SUNAT y servicios cuando estés listo.' }
          );
        }}
      />

      {/* Dialog Editar Empresa */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle>Editar empresa</DialogTitle>
            <DialogDescription>
              Actualiza los datos de la empresa.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>RUC *</Label>
                <Input
                  value={formData.ruc ?? ''}
                  onChange={(e) => setFormData({ ...formData, ruc: e.target.value })}
                  placeholder="11 dígitos"
                  maxLength={11}
                />
              </div>
              <div>
                <Label>Razón social *</Label>
                <Input
                  value={formData.razon_social ?? ''}
                  onChange={(e) => setFormData({ ...formData, razon_social: e.target.value })}
                  placeholder="Nombre legal"
                />
              </div>
            </div>
            <div>
              <Label>Nombre comercial</Label>
              <Input
                value={formData.nombre_comercial ?? ''}
                onChange={(e) => setFormData({ ...formData, nombre_comercial: e.target.value })}
                placeholder="Marca o nombre comercial"
              />
            </div>
            <div>
              <Label>Slug portal de reservas</Label>
              <Input
                value={formData.booking_slug ?? ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    booking_slug: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, '')
                      .replace(/--+/g, '-'),
                  })
                }
                placeholder="mi-clinica"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                URL pública:{' '}
                <span className="font-mono">
                  /public/booking/{formData.booking_slug || 'tu-slug'}
                </span>
              </p>
            </div>
            <div>
              <Label>Dirección *</Label>
              <Input
                value={formData.direccion ?? ''}
                onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                placeholder="Calle, número"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Ubigeo (6 dígitos) *</Label>
                <Input
                  value={formData.ubigeo ?? ''}
                  onChange={(e) => setFormData({ ...formData, ubigeo: e.target.value })}
                  placeholder="150101"
                  maxLength={6}
                />
              </div>
              <div>
                <Label>Distrito *</Label>
                <Input
                  value={formData.distrito ?? ''}
                  onChange={(e) => setFormData({ ...formData, distrito: e.target.value })}
                  placeholder="Miraflores"
                />
              </div>
              <div>
                <Label>Provincia</Label>
                <Input
                  value={formData.provincia ?? ''}
                  onChange={(e) => setFormData({ ...formData, provincia: e.target.value })}
                  placeholder="Lima"
                />
              </div>
            </div>
            <div>
              <Label>Departamento</Label>
              <Input
                value={formData.departamento ?? ''}
                onChange={(e) => setFormData({ ...formData, departamento: e.target.value })}
                placeholder="Lima"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={formData.email ?? ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="contacto@empresa.pe"
                />
              </div>
              <div>
                <Label>Teléfono</Label>
                <Input
                  value={formData.telefono ?? ''}
                  onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                  placeholder="+51 999 999 999"
                />
              </div>
            </div>
            {!editingCompany && (
              <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                <div>
                  <Label>Usuario SOL (requerido backend)</Label>
                  <Input
                    value={formData.usuario_sol ?? ''}
                    onChange={(e) => setFormData({ ...formData, usuario_sol: e.target.value })}
                    placeholder="RUC+MODDATOS por defecto"
                  />
                </div>
                <div>
                  <Label>Clave SOL</Label>
                  <Input
                    type="password"
                    value={formData.clave_sol ?? ''}
                    onChange={(e) => setFormData({ ...formData, clave_sol: e.target.value })}
                    placeholder="moddatos por defecto"
                  />
                </div>
              </div>
            )}
            {canCreateCompany && (
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.activo ?? true}
                  onCheckedChange={(v) => setFormData({ ...formData, activo: v })}
                />
                <Label>Activa</Label>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveCompany} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Horarios laborales */}
      <Dialog open={!!showHours} onOpenChange={() => setShowHours(null)}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>Horarios laborales</DialogTitle>
            <DialogDescription>
              {showHours && (
                <>Días y horarios en los que la empresa trabaja. Las citas solo se permiten en estos rangos.</>
              )}
            </DialogDescription>
          </DialogHeader>
          {showHours && (
            <>
              <p className="text-sm font-medium text-muted-foreground">{showHours.razon_social}</p>
              {hoursLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : (
                <div className="space-y-3 py-2">
                  {Object.entries(DAY_LABELS).map(([day, label]) => (
                    <div key={day} className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-2 w-28">
                        <Switch
                          checked={workingHours[day]?.open ?? false}
                          onCheckedChange={(v) => setDayHours(day, 'open', v)}
                        />
                        <span className="text-sm">{label}</span>
                      </div>
                      {workingHours[day]?.open && (
                        <div className="flex items-center gap-2">
                          <Input
                            type="time"
                            value={workingHours[day]?.start ?? '08:00'}
                            onChange={(e) => setDayHours(day, 'start', e.target.value)}
                            className="w-28"
                          />
                          <span className="text-muted-foreground">a</span>
                          <Input
                            type="time"
                            value={workingHours[day]?.end ?? '18:00'}
                            onChange={(e) => setDayHours(day, 'end', e.target.value)}
                            className="w-28"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowHours(null)}>
                  Cerrar
                </Button>
                <Button onClick={handleSaveWorkingHours} disabled={saving || hoursLoading}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  Guardar horarios
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Configurar sedes (sucursales) de la empresa seleccionada */}
      <BranchesConfigModal
        open={!!branchesTarget}
        onOpenChange={(open) => { if (!open) setBranchesTarget(null); }}
        companyId={branchesTarget?.id ?? null}
      />
    </div>
  );
}
