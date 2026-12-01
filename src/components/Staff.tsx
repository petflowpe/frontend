import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Users,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Car,
  Scissors,
  Star,
  Calendar,
  Clock,
  Edit2,
  Trash2,
  Settings,
  CreditCard,
  Briefcase,
  IdCard,
  User as UserIcon,
  Shield,
  Camera,
  Building2,
  RefreshCw,
  KeyRound,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  LogOut,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../utils/api/client';
import { ApiValidationError } from '../utils/api/config';
import { API } from '../utils/api/endpoints';
import { useRoles } from '../hooks/useRoles';
import { RolesModule } from './roles/RolesModule';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from './ui/dialog';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Switch } from './ui/switch';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';
import {
  EMPLOYEE_POSITION_OPTIONS,
  EMPLOYEE_STATUS_OPTIONS,
  COST_CENTER_OPTIONS,
  GENDER_OPTIONS,
  WORKDAY_TYPES,
  PERU_DEPARTMENTS,
  PERU_DISTRICTS_LIMA,
  PERU_PROVINCES_LIMA,
  PERU_POSTAL_CODES,
  PERU_BANKS,
} from '../config/defaults';
import type { CompanyBranchOption, WeeklyWorkSchedule } from './users/types';

interface StaffProps {
  currentUser?: {
    id?: string | number;
    companyId?: number | string;
    role?: string;
    permissions?: string[];
  } | null;
  currentUserId?: string | number;
  companyId?: number | string;
}

interface DayAvailability {
  start: string;
  end: string;
  available: boolean;
}

type AvailabilityMap = Record<string, DayAvailability>;

interface StaffRecord {
  id: number;
  name: string;
  initials: string;
  avatar: string;
  email: string;
  phone: string;
  roleId: number;
  roleKey: string;
  roleDisplay: string;
  active: boolean;
  documentType: string;
  documentNumber: string;
  birthDate: string;
  gender: string;
  address: string;
  district: string;
  province: string;
  department: string;
  postalCode: string;
  country: string;
  position: string;
  costCenter: string;
  salary: number;
  workday: 'full' | 'part';
  status: string;
  vehicle: string;
  license: string;
  bankEntity: string;
  bankAccount: string;
  specialties: string[];
  hireDate: string;
  agendaEnabled: boolean;
  allBranchesAccess: boolean;
  branchIds: number[];
  availability: AvailabilityMap;
  rating: number;
  completedServices: number;
  performance: {
    punctuality: number;
    quality: number;
    customerSatisfaction: number;
  };
  lastLoginAt?: string;
}

const DOC_TYPE_OPTIONS = [
  { id: 'DNI', label: 'DNI' },
  { id: 'CE', label: 'Carnet de Extranjería' },
  { id: 'PASS', label: 'Pasaporte' },
  { id: 'RUC', label: 'RUC' },
];

const DAY_NAMES: Record<string, string> = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
  saturday: 'Sábado',
  sunday: 'Domingo',
};

const DEFAULT_AVAILABILITY_FULL: AvailabilityMap = {
  monday: { start: '08:00', end: '18:00', available: true },
  tuesday: { start: '08:00', end: '18:00', available: true },
  wednesday: { start: '08:00', end: '18:00', available: true },
  thursday: { start: '08:00', end: '18:00', available: true },
  friday: { start: '08:00', end: '18:00', available: true },
  saturday: { start: '08:00', end: '14:00', available: true },
  sunday: { start: '09:00', end: '13:00', available: false },
};

const DEFAULT_AVAILABILITY_PART: AvailabilityMap = {
  monday: { start: '09:00', end: '13:00', available: true },
  tuesday: { start: '09:00', end: '13:00', available: true },
  wednesday: { start: '09:00', end: '13:00', available: true },
  thursday: { start: '09:00', end: '13:00', available: true },
  friday: { start: '09:00', end: '13:00', available: true },
  saturday: { start: '09:00', end: '13:00', available: false },
  sunday: { start: '09:00', end: '13:00', available: false },
};

function scheduleToAvailability(ws?: WeeklyWorkSchedule | null): AvailabilityMap {
  if (!ws || typeof ws !== 'object') return { ...DEFAULT_AVAILABILITY_FULL };
  const out: AvailabilityMap = {};
  for (const key of Object.keys(DAY_NAMES)) {
    const d = (ws as Record<string, any>)[key];
    out[key] = {
      available: Boolean(d?.enabled ?? d?.available ?? false),
      start: d?.start || '08:00',
      end: d?.end || '18:00',
    };
  }
  return out;
}

function availabilityToSchedule(av: AvailabilityMap): WeeklyWorkSchedule {
  const out: any = {};
  for (const key of Object.keys(DAY_NAMES)) {
    const d = av[key] ?? { available: false, start: '08:00', end: '18:00' };
    out[key] = {
      enabled: Boolean(d.available),
      start: d.start || '08:00',
      end: d.end || '18:00',
    };
  }
  return out as WeeklyWorkSchedule;
}

function compressAvatarFile(file: File, maxSize = 240): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function mapApiUserToStaff(row: any): StaffRecord {
  const sp = (row.staff_profile && typeof row.staff_profile === 'object') ? row.staff_profile : {};
  const isActive = row.active !== false;
  const workday: 'full' | 'part' =
    row.work_schedule_type === 'part_time' || sp.workday === 'part' ? 'part' : 'full';
  const docTypeRaw = String(row.document_type || sp.documentType || 'DNI').toUpperCase();
  const normalizedDocType = ['DNI', 'CE', 'RUC', 'PASS'].includes(docTypeRaw) ? docTypeRaw : 'DNI';

  return {
    id: Number(row.id),
    name: row.name || '',
    initials: row.initials || '',
    avatar: row.avatar || '',
    email: row.email || '',
    phone: row.phone || sp.phone || '',
    roleId: Number(row.role_id || 0),
    roleKey: row.role || '',
    roleDisplay: row.role_display || row.role || 'Usuario',
    active: isActive,
    documentType: normalizedDocType,
    documentNumber: row.document_number || sp.documentNumber || '',
    birthDate: sp.birthDate || '',
    gender: sp.gender || 'male',
    address: sp.address || '',
    district: sp.district || PERU_DISTRICTS_LIMA[0],
    province: sp.province || PERU_PROVINCES_LIMA[0],
    department: sp.department || PERU_DEPARTMENTS[0],
    postalCode: sp.postalCode || '',
    country: sp.country || 'Perú',
    position: sp.position || row.role_display || 'Groomer',
    costCenter: sp.costCenter || COST_CENTER_OPTIONS[0],
    salary: Number(sp.salary ?? 0),
    workday,
    status: !isActive ? 'inactive' : (sp.status || 'active'),
    vehicle: sp.vehicle || '',
    license: sp.license || '',
    bankEntity: sp.bankEntity || PERU_BANKS[0],
    bankAccount: sp.bankAccount || '',
    specialties: Array.isArray(sp.specialties) ? sp.specialties : [],
    hireDate: sp.hireDate || (row.created_at ? String(row.created_at).slice(0, 10) : ''),
    agendaEnabled: Boolean(row.agenda_enabled ?? false),
    allBranchesAccess: row.all_branches_access !== false,
    branchIds: Array.isArray(row.branch_ids) ? row.branch_ids.map(Number) : [],
    availability: scheduleToAvailability(row.work_schedule || sp.availability),
    rating: Number(sp.rating ?? 5.0),
    completedServices: Number(sp.completedServices ?? 0),
    performance: {
      punctuality: Number(sp.performance?.punctuality ?? 95),
      quality: Number(sp.performance?.quality ?? 95),
      customerSatisfaction: Number(sp.performance?.customerSatisfaction ?? 95),
    },
    lastLoginAt: row.last_login_at || undefined,
  };
}

function loadCatalog<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

export function Staff({ currentUser, currentUserId, companyId }: StaffProps = {}) {
  const effectiveCompanyId = companyId ?? currentUser?.companyId ?? 1;
  const selfId = Number(currentUserId ?? currentUser?.id ?? 0);

  const [mainSection, setMainSection] = useState<'staff' | 'roles'>('staff');
  const [employees, setEmployees] = useState<StaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [companyBranches, setCompanyBranches] = useState<CompanyBranchOption[]>([]);
  const {
    roles: apiRoles,
    loading: rolesLoading,
    fetchRoles,
    createRole,
    updateRole,
    toggleRole,
    deleteRole,
  } = useRoles();

  const [showNewEmployee, setShowNewEmployee] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [selectedEmployee, setSelectedEmployee] = useState<StaffRecord | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<StaffRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffRecord | null>(null);
  const [resetPassTarget, setResetPassTarget] = useState<StaffRecord | null>(null);
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetBusy, setResetBusy] = useState(false);

  // Estados para los diálogos de configuración (persistidos en BD via companies/{id}/config/staff_catalogs)
  const [showPositionConfig, setShowPositionConfig] = useState(false);
  const [showStatusConfig, setShowStatusConfig] = useState(false);
  const [showCostCenterConfig, setShowCostCenterConfig] = useState(false);

  const [positions, setPositions] = useState<string[]>([...EMPLOYEE_POSITION_OPTIONS]);
  const [statuses, setStatuses] = useState<Array<{ id: string; label: string }>>([...EMPLOYEE_STATUS_OPTIONS]);
  const [costCenters, setCostCenters] = useState<string[]>([...COST_CENTER_OPTIONS]);

  const loadStaffCatalogs = useCallback(async () => {
    try {
      const res = await apiClient.get<{
        data?: { config?: { positions?: string[]; statuses?: Array<{ id: string; label: string }>; costCenters?: string[] } };
      }>(`/companies/${effectiveCompanyId}/config/staff_catalogs`);
      const cfg = res?.data?.config;
      if (cfg && typeof cfg === 'object') {
        if (Array.isArray(cfg.positions) && cfg.positions.length > 0) setPositions(cfg.positions);
        if (Array.isArray(cfg.statuses) && cfg.statuses.length > 0) setStatuses(cfg.statuses);
        if (Array.isArray(cfg.costCenters) && cfg.costCenters.length > 0) setCostCenters(cfg.costCenters);
      }
    } catch {
      /* mantener defaults */
    }
  }, [effectiveCompanyId]);

  const persistCatalogs = async (
    nextPositions: string[],
    nextStatuses: Array<{ id: string; label: string }>,
    nextCostCenters: string[],
    successMsg: string
  ) => {
    try {
      await apiClient.put(`/companies/${effectiveCompanyId}/config/staff_catalogs`, {
        positions: nextPositions,
        statuses: nextStatuses,
        costCenters: nextCostCenters,
      });
      toast.success(successMsg);
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo guardar en el servidor');
    }
  };

  const savePositions = (next: string[]) => {
    setPositions(next);
    persistCatalogs(next, statuses, costCenters, 'Puestos guardados en BD');
  };
  const saveStatuses = (next: Array<{ id: string; label: string }>) => {
    setStatuses(next);
    persistCatalogs(positions, next, costCenters, 'Estados guardados en BD');
  };
  const saveCostCenters = (next: string[]) => {
    setCostCenters(next);
    persistCatalogs(positions, statuses, next, 'Centros de costo guardados en BD');
  };

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { per_page: 100 };
      if (effectiveCompanyId) params.company_id = effectiveCompanyId;
      const res = await apiClient.get<{ success?: boolean; data?: any[] }>(API.users.list, params);
      const list = Array.isArray(res?.data) ? res.data.map(mapApiUserToStaff) : [];
      setEmployees(list);
      setSelectedEmployee((prev) => (prev ? list.find((e) => e.id === prev.id) ?? list[0] ?? null : list[0] ?? null));
    } catch (e: any) {
      console.error('Error cargando personal', e);
      toast.error(e?.message || 'Error al cargar personal');
    } finally {
      setLoading(false);
    }
  }, [effectiveCompanyId]);

  const loadBranches = useCallback(async () => {
    try {
      const res = await apiClient.get<{ data?: any[] }>(API.branches.list, {
        company_id: effectiveCompanyId,
        per_page: 100,
      });
      const raw = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? (res as any[]) : [];
      setCompanyBranches(
        raw.map((b: any) => ({
          id: Number(b.id),
          codigo: b.codigo || '',
          nombre: b.nombre || `Unidad #${b.id}`,
          activo: b.activo !== false,
        }))
      );
    } catch {
      setCompanyBranches([]);
    }
  }, [effectiveCompanyId]);

  useEffect(() => {
    loadStaff();
    loadBranches();
    loadStaffCatalogs();
  }, [loadStaff, loadBranches, loadStaffCatalogs]);

  const activeBranches = useMemo(() => companyBranches.filter((b) => b.activo), [companyBranches]);

  const assignableRoles = useMemo(() => {
    const isSuper = (currentUser?.role || '').toLowerCase() === 'super_admin';
    return apiRoles.filter((r) => isSuper || r.name !== 'super_admin');
  }, [apiRoles, currentUser?.role]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
      case 'vacation':
        return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
      case 'sick':
        return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
      case 'inactive':
        return 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusText = (status: string) => {
    const statusObj = statuses.find((s) => s.id === status);
    return statusObj ? statusObj.label : status;
  };

  const filteredEmployees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesRole = filterRole === 'all' || String(emp.roleId) === filterRole;
      if (!matchesRole) return false;
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        emp.phone.toLowerCase().includes(q) ||
        emp.roleDisplay.toLowerCase().includes(q) ||
        emp.costCenter.toLowerCase().includes(q)
      );
    });
  }, [employees, searchTerm, filterRole]);

  const handleSaveEmployee = async (formData: any) => {
    setSaving(true);
    try {
      const roleId = Number(formData.roleId || assignableRoles[0]?.id || 0);
      if (!roleId) {
        toast.error('Seleccione un rol de acceso');
        return;
      }

      const payload: Record<string, unknown> = {
        name: String(formData.name || '').trim(),
        email: String(formData.email || '').trim().toLowerCase(),
        role_id: roleId,
        company_id: Number(effectiveCompanyId) || undefined,
        active: formData.status !== 'inactive',
        phone: String(formData.phone || '').trim() || null,
        initials: String(formData.initials || '').trim() || null,
        avatar: formData.avatar || null,
        document_type: formData.documentNumber?.trim() ? formData.documentType || 'DNI' : null,
        document_number: formData.documentNumber?.trim() || null,
        agenda_enabled: Boolean(formData.agendaEnabled),
        work_schedule_type: formData.workday === 'part' ? 'part_time' : 'full_time',
        work_schedule: availabilityToSchedule(formData.availability),
        all_branches_access: Boolean(formData.allBranchesAccess),
        branch_ids: formData.allBranchesAccess ? [] : (formData.branchIds || []),
        staff_profile: {
          birthDate: formData.birthDate || '',
          gender: formData.gender || 'male',
          address: formData.address || '',
          district: formData.district || '',
          province: formData.province || '',
          department: formData.department || '',
          postalCode: formData.postalCode || '',
          country: formData.country || 'Perú',
          position: formData.position || '',
          costCenter: formData.costCenter || '',
          salary: Number(formData.salary || 0),
          workday: formData.workday || 'full',
          status: formData.status || 'active',
          vehicle: formData.vehicle || '',
          license: formData.license || '',
          bankEntity: formData.bankEntity || '',
          bankAccount: formData.bankAccount || '',
          specialties: Array.isArray(formData.specialties) ? formData.specialties : [],
          hireDate: formData.hireDate || new Date().toISOString().slice(0, 10),
        },
      };

      if (formData.password && String(formData.password).trim() !== '') {
        payload.password = String(formData.password);
      }

      if (editingEmployee) {
        await apiClient.put(API.users.byId(editingEmployee.id), payload);
        toast.success('Colaborador actualizado correctamente');
      } else {
        await apiClient.post(API.users.list, payload);
        toast.success('Colaborador creado correctamente');
      }

      setEditingEmployee(null);
      setShowNewEmployee(false);
      await loadStaff();
    } catch (e: any) {
      if (e instanceof ApiValidationError && e.errors) {
        const firstMsg = Object.values(e.errors).flat()[0];
        toast.error(firstMsg || e.message || 'Revise los campos del formulario');
      } else {
        toast.error(e?.message || 'Error al guardar colaborador');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (emp: StaffRecord) => {
    if (emp.id === selfId) {
      toast.error('No puedes desactivar tu propia cuenta');
      return;
    }
    try {
      const nextActive = !emp.active;
      await apiClient.put(API.users.byId(emp.id), {
        active: nextActive,
        staff_profile: { status: nextActive ? 'active' : 'inactive' },
      });
      toast.success(nextActive ? 'Colaborador activado' : 'Colaborador desactivado');
      await loadStaff();
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo cambiar el estado');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(API.users.byId(deleteTarget.id));
      toast.success('Colaborador eliminado');
      if (selectedEmployee?.id === deleteTarget.id) setSelectedEmployee(null);
      setDeleteTarget(null);
      await loadStaff();
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo eliminar el colaborador');
    }
  };

  const handleRevokeSessions = async (emp: StaffRecord) => {
    if (emp.id === selfId) {
      toast.info('Para cerrar tu propia sesión usa el botón Salir');
      return;
    }
    try {
      const res = await apiClient.post<{ message?: string }>(API.users.revokeTokens(emp.id), {});
      toast.success(res?.message || `Sesiones cerradas para ${emp.name}`);
    } catch (e: any) {
      toast.error(e?.message || 'No se pudieron cerrar las sesiones');
    }
  };

  const handleConfirmResetPassword = async () => {
    if (!resetPassTarget) return;
    if (resetNewPass && resetNewPass.length < 8) {
      toast.error('La nueva contraseña debe tener al menos 8 caracteres');
      return;
    }
    setResetBusy(true);
    try {
      const body = resetNewPass.trim() ? { password: resetNewPass.trim() } : {};
      const res = await apiClient.post<{ message?: string }>(API.users.resetPassword(resetPassTarget.id), body);
      toast.success(res?.message || 'Contraseña actualizada correctamente');
      setResetPassTarget(null);
      setResetNewPass('');
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo resetear la contraseña');
    } finally {
      setResetBusy(false);
    }
  };

  const activeEmployees = employees.filter((emp) => emp.active).length;
  const agendaEmployees = employees.filter((emp) => emp.agendaEnabled).length;
  const averageRating = employees.length
    ? employees.reduce((acc, emp) => acc + (emp.rating || 0), 0) / employees.length
    : 0;
  const totalServices = employees.reduce((acc, emp) => acc + (emp.completedServices || 0), 0);

  if (mainSection === 'roles') {
    return (
      <div className="mx-auto w-full min-w-0 max-w-[1600px] p-4 sm:p-6">
        <RolesModule
          onBackToUsers={() => setMainSection('staff')}
          roles={apiRoles}
          loading={rolesLoading}
          fetchRoles={fetchRoles}
          onCreate={createRole}
          onUpdate={updateRole}
          onToggle={toggleRole}
          onDelete={deleteRole}
        />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
            <Users className="h-6 w-6" />
            Personal y Equipo
          </h1>
          <p className="text-sm text-muted-foreground">
            Administra usuarios, roles, puestos, centros de costo, horarios y acceso a unidades vehiculares
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Botón Configurar Roles (BD real) */}
          <Button
            variant="outline"
            onClick={() => setMainSection('roles')}
            className="border-violet-400/50 bg-violet-500/10 text-violet-700 hover:bg-violet-500/20 dark:text-violet-200"
          >
            <Shield className="h-4 w-4 mr-2" />
            Configurar Roles
          </Button>

          {/* Botón Configurar Puestos */}
          <Dialog open={showPositionConfig} onOpenChange={setShowPositionConfig}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Briefcase className="h-4 w-4 mr-2" />
                Config. Puestos
              </Button>
            </DialogTrigger>
            <ConfigDialog
              title="Configurar Puestos"
              items={positions}
              onSave={savePositions}
              onClose={() => setShowPositionConfig(false)}
            />
          </Dialog>

          {/* Botón Configurar Estados */}
          <Dialog open={showStatusConfig} onOpenChange={setShowStatusConfig}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Settings className="h-4 w-4 mr-2" />
                Config. Estados
              </Button>
            </DialogTrigger>
            <StatusConfigDialog
              items={statuses}
              onSave={saveStatuses}
              onClose={() => setShowStatusConfig(false)}
            />
          </Dialog>

          {/* Botón Configurar Centro de Costo */}
          <Dialog open={showCostCenterConfig} onOpenChange={setShowCostCenterConfig}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <CreditCard className="h-4 w-4 mr-2" />
                Config. Centro de Costo
              </Button>
            </DialogTrigger>
            <ConfigDialog
              title="Configurar Centros de Costo"
              items={costCenters}
              onSave={saveCostCenters}
              onClose={() => setShowCostCenterConfig(false)}
            />
          </Dialog>

          {/* Botón Nuevo Colaborador */}
          <Dialog
            open={showNewEmployee}
            onOpenChange={(open) => {
              setShowNewEmployee(open);
              if (!open) setEditingEmployee(null);
            }}
          >
            <DialogTrigger asChild>
              <Button onClick={() => setEditingEmployee(null)}>
                <Plus className="h-4 w-4 mr-2" />
                Nuevo Colaborador
              </Button>
            </DialogTrigger>
            {showNewEmployee && (
              <EmployeeDialog
                employee={editingEmployee}
                positions={positions}
                statuses={statuses}
                costCenters={costCenters}
                roles={assignableRoles}
                branches={activeBranches}
                saving={saving}
                onSave={handleSaveEmployee}
                onClose={() => {
                  setShowNewEmployee(false);
                  setEditingEmployee(null);
                }}
              />
            )}
          </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="h-12 w-12 bg-blue-500/15 rounded-lg flex items-center justify-center">
              <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{activeEmployees}</p>
              <p className="text-sm text-muted-foreground">Colaboradores Activos</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="h-12 w-12 bg-emerald-500/15 rounded-lg flex items-center justify-center">
              <Calendar className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{agendaEmployees}</p>
              <p className="text-sm text-muted-foreground">Habilitados en Agenda</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="h-12 w-12 bg-amber-500/15 rounded-lg flex items-center justify-center">
              <Star className="h-6 w-6 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{averageRating.toFixed(1)}</p>
              <p className="text-sm text-muted-foreground">Rating Promedio</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="h-12 w-12 bg-purple-500/15 rounded-lg flex items-center justify-center">
              <Scissors className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalServices}</p>
              <p className="text-sm text-muted-foreground">Servicios Completados</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Buscador + Filtro por rol */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Buscar por nombre, puesto, rol, email, celular o centro de costo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="all">Todos los roles</option>
          {apiRoles.map((r) => (
            <option key={r.id} value={String(r.id)}>
              {r.display_name}
            </option>
          ))}
        </select>
        <Button variant="outline" size="icon" onClick={loadStaff} disabled={loading} title="Actualizar">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* Contenido principal: Lista + Panel Detalle */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.8fr) minmax(320px, 1fr)',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        {/* Lista de colaboradores */}
        <div className="space-y-4">
          {loading ? (
            <Card className="p-8 text-center text-muted-foreground">Cargando personal...</Card>
          ) : filteredEmployees.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">
              No se encontraron colaboradores con los filtros actuales.
            </Card>
          ) : (
            filteredEmployees.map((employee) => {
              const isSelf = employee.id === selfId;
              return (
                <Card
                  key={employee.id}
                  className={`p-5 cursor-pointer transition-all hover:shadow-md ${
                    selectedEmployee?.id === employee.id ? 'ring-2 ring-primary shadow-md' : ''
                  }`}
                  onClick={() => setSelectedEmployee(employee)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start space-x-4 flex-1 min-w-0">
                      {employee.avatar ? (
                        <img
                          src={employee.avatar}
                          alt={employee.name}
                          className="h-14 w-14 rounded-xl object-cover border border-border shrink-0"
                        />
                      ) : (
                        <div className="h-14 w-14 bg-primary/15 text-primary rounded-xl flex items-center justify-center font-bold text-lg shrink-0">
                          {(employee.initials || employee.name.slice(0, 2)).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <h3 className="font-semibold text-base truncate">{employee.name}</h3>
                          {isSelf && (
                            <Badge variant="outline" className="text-[10px] border-blue-400 text-blue-600">
                              TÚ
                            </Badge>
                          )}
                          <Badge variant="outline" className={getStatusColor(employee.status)}>
                            {getStatusText(employee.status)}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            <Shield className="h-3 w-3 mr-1" />
                            {employee.roleDisplay}
                          </Badge>
                          {employee.agendaEnabled && (
                            <Badge variant="outline" className="text-xs border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
                              <Calendar className="h-3 w-3 mr-1" />
                              {employee.workday === 'part' ? 'Parcial' : 'Completo'}
                            </Badge>
                          )}
                        </div>

                        <div
                          className="text-xs text-muted-foreground mb-2.5"
                          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '6px 14px' }}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Briefcase className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{employee.position}</span>
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Mail className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{employee.email}</span>
                          </div>
                          {employee.phone && (
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Phone className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{employee.phone}</span>
                            </div>
                          )}
                          {employee.costCenter && (
                            <div className="flex items-center gap-1.5 min-w-0">
                              <CreditCard className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{employee.costCenter}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="inline-flex items-center gap-1.5 text-xs bg-muted px-2.5 py-1 rounded-md">
                            <Car className="h-3.5 w-3.5 text-primary" />
                            <span className="font-medium">
                              {employee.allBranchesAccess
                                ? 'Todas las unidades (rotación diaria)'
                                : `${employee.branchIds.length} unidad(es) asignada(s)`}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          title="Editar"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingEmployee(employee);
                            setShowNewEmployee(true);
                          }}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          title="Resetear contraseña"
                          onClick={(e) => {
                            e.stopPropagation();
                            setResetNewPass('');
                            setResetPassTarget(employee);
                          }}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </Button>
                        {!isSelf && (
                          <Button
                            size="sm"
                            variant="outline"
                            title="Cerrar sesiones activas"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRevokeSessions(employee);
                            }}
                          >
                            <LogOut className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {!isSelf && (
                          <Button
                            size="sm"
                            variant="outline"
                            title={employee.active ? 'Desactivar' : 'Activar'}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleActive(employee);
                            }}
                          >
                            {employee.active ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                          </Button>
                        )}
                        {!isSelf && employee.roleKey !== 'super_admin' && (
                          <Button
                            size="sm"
                            variant="outline"
                            title="Eliminar"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(employee);
                            }}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {/* Panel de detalle lateral */}
        <div>
          {selectedEmployee ? (
            <Card className="p-5 sticky top-6">
              <div className="flex items-center gap-3 mb-4">
                {selectedEmployee.avatar ? (
                  <img
                    src={selectedEmployee.avatar}
                    alt={selectedEmployee.name}
                    className="h-12 w-12 rounded-full object-cover border border-border"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold">
                    {(selectedEmployee.initials || selectedEmployee.name.slice(0, 2)).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-semibold truncate">{selectedEmployee.name}</h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                    <Badge variant="outline" className={getStatusColor(selectedEmployee.status)}>
                      {getStatusText(selectedEmployee.status)}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {selectedEmployee.roleDisplay}
                    </Badge>
                  </div>
                </div>
              </div>

              <Tabs defaultValue="info" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="info">Info</TabsTrigger>
                  <TabsTrigger value="personal">Personal</TabsTrigger>
                  <TabsTrigger value="schedule">Horario</TabsTrigger>
                  <TabsTrigger value="performance">Métricas</TabsTrigger>
                </TabsList>

                <TabsContent value="info" className="space-y-3 mt-4 text-sm">
                  <div className="p-3 bg-muted/60 rounded-lg">
                    <span className="font-medium text-xs text-muted-foreground">Puesto / Cargo</span>
                    <p className="mt-0.5 font-medium">{selectedEmployee.position || '—'}</p>
                  </div>
                  <div className="p-3 bg-muted/60 rounded-lg">
                    <span className="font-medium text-xs text-muted-foreground">Email</span>
                    <p className="mt-0.5 break-all">{selectedEmployee.email}</p>
                  </div>
                  <div className="p-3 bg-muted/60 rounded-lg">
                    <span className="font-medium text-xs text-muted-foreground">Celular</span>
                    <p className="mt-0.5">{selectedEmployee.phone || '—'}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 bg-muted/60 rounded-lg">
                      <span className="font-medium text-xs text-muted-foreground">Jornada</span>
                      <p className="mt-0.5">{selectedEmployee.workday === 'part' ? 'Tiempo Parcial' : 'Tiempo Completo'}</p>
                    </div>
                    <div className="p-3 bg-muted/60 rounded-lg">
                      <span className="font-medium text-xs text-muted-foreground">Centro de Costo</span>
                      <p className="mt-0.5">{selectedEmployee.costCenter || '—'}</p>
                    </div>
                  </div>
                  <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg">
                    <span className="font-medium text-xs text-primary">Acceso a Unidades Vehiculares</span>
                    <p className="mt-0.5 font-medium">
                      {selectedEmployee.allBranchesAccess
                        ? 'Todas las unidades (elige cada día al operar)'
                        : selectedEmployee.branchIds
                            .map((id) => companyBranches.find((b) => b.id === id)?.nombre || `Unidad #${id}`)
                            .join(', ') || 'Sin unidades'}
                    </p>
                  </div>
                  {selectedEmployee.specialties.length > 0 && (
                    <div className="p-3 bg-muted/60 rounded-lg">
                      <span className="font-medium text-xs text-muted-foreground">Especialidades</span>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {selectedEmployee.specialties.map((s, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="personal" className="space-y-3 mt-4 text-sm">
                  <div className="p-3 bg-muted/60 rounded-lg">
                    <span className="font-medium text-xs text-muted-foreground">Documento</span>
                    <p className="mt-0.5">
                      {selectedEmployee.documentNumber
                        ? `${selectedEmployee.documentType} - ${selectedEmployee.documentNumber}`
                        : 'No registrado'}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 bg-muted/60 rounded-lg">
                      <span className="font-medium text-xs text-muted-foreground">Nacimiento</span>
                      <p className="mt-0.5">{selectedEmployee.birthDate || '—'}</p>
                    </div>
                    <div className="p-3 bg-muted/60 rounded-lg">
                      <span className="font-medium text-xs text-muted-foreground">Sexo</span>
                      <p className="mt-0.5">{selectedEmployee.gender === 'female' ? 'Femenino' : 'Masculino'}</p>
                    </div>
                  </div>
                  <div className="p-3 bg-muted/60 rounded-lg">
                    <span className="font-medium text-xs text-muted-foreground">Dirección / Ubicación</span>
                    <p className="mt-0.5">
                      {[selectedEmployee.address, selectedEmployee.district, selectedEmployee.department]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </p>
                  </div>
                  <div className="p-3 bg-muted/60 rounded-lg">
                    <span className="font-medium text-xs text-muted-foreground">Datos Bancarios</span>
                    <p className="mt-0.5">{selectedEmployee.bankEntity || '—'}</p>
                    {selectedEmployee.bankAccount && (
                      <p className="text-xs text-muted-foreground mt-0.5">Cta: {selectedEmployee.bankAccount}</p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 bg-muted/60 rounded-lg">
                      <span className="font-medium text-xs text-muted-foreground">Ingreso</span>
                      <p className="mt-0.5">{selectedEmployee.hireDate || '—'}</p>
                    </div>
                    <div className="p-3 bg-muted/60 rounded-lg">
                      <span className="font-medium text-xs text-muted-foreground">Sueldo Base</span>
                      <p className="mt-0.5">S/ {selectedEmployee.salary.toFixed(2)}</p>
                    </div>
                  </div>
                  {selectedEmployee.license && (
                    <div className="p-3 bg-muted/60 rounded-lg">
                      <span className="font-medium text-xs text-muted-foreground">Licencia de conducir</span>
                      <p className="mt-0.5">{selectedEmployee.license}</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="schedule" className="space-y-2.5 mt-4">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Estado en agenda:</span>
                    <Badge variant={selectedEmployee.agendaEnabled ? 'default' : 'secondary'}>
                      {selectedEmployee.agendaEnabled ? 'Habilitado en agenda' : 'No aparece en agenda'}
                    </Badge>
                  </div>
                  {Object.entries(selectedEmployee.availability).map(([day, schedule]) => (
                    <div key={day} className="flex items-center justify-between p-2.5 bg-muted/60 rounded-lg text-sm">
                      <span className="font-medium">{DAY_NAMES[day] || day}</span>
                      {schedule.available ? (
                        <span className="text-xs text-primary font-semibold">
                          {schedule.start} - {schedule.end}
                        </span>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          Libre
                        </Badge>
                      )}
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="performance" className="space-y-4 mt-4">
                  <div className="space-y-3 text-sm">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Puntualidad</span>
                        <span className="font-medium">{selectedEmployee.performance.punctuality}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${selectedEmployee.performance.punctuality}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Calidad del trabajo</span>
                        <span className="font-medium">{selectedEmployee.performance.quality}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-emerald-600 h-2 rounded-full"
                          style={{ width: `${selectedEmployee.performance.quality}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Satisfacción del cliente</span>
                        <span className="font-medium">{selectedEmployee.performance.customerSatisfaction}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-purple-600 h-2 rounded-full"
                          style={{ width: `${selectedEmployee.performance.customerSatisfaction}%` }}
                        />
                      </div>
                    </div>
                    <div className="pt-3 border-t flex items-center justify-between">
                      <span>Rating general:</span>
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                        <span className="font-semibold">{selectedEmployee.rating.toFixed(1)}/5</span>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </Card>
          ) : (
            <Card className="p-8 text-center sticky top-6">
              <div className="h-14 w-14 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="h-7 w-7 text-muted-foreground" />
              </div>
              <h3 className="text-base font-medium mb-1">Selecciona un colaborador</h3>
              <p className="text-muted-foreground text-xs">
                Haz clic en una tarjeta para ver su ficha completa, horario y unidades asignadas.
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* Modal Resetear contraseña */}
      <Dialog open={Boolean(resetPassTarget)} onOpenChange={(open) => !open && setResetPassTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              Resetear contraseña
            </DialogTitle>
            <DialogDescription>
              Define una nueva contraseña para <strong>{resetPassTarget?.name}</strong> o deja vacío para enviar enlace de recuperación.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="reset-pass-input">Nueva contraseña (opcional)</Label>
              <Input
                id="reset-pass-input"
                type="password"
                value={resetNewPass}
                onChange={(e) => setResetNewPass(e.target.value)}
                placeholder="Mín. 8 caracteres (mayúscula, minúscula y número)"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setResetPassTarget(null)} disabled={resetBusy}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmResetPassword} disabled={resetBusy}>
              {resetBusy ? 'Procesando...' : 'Aplicar'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmación de eliminación */}
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar colaborador?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará la cuenta de <strong>{deleteTarget?.name}</strong> y revocará su acceso al sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive text-destructive-foreground">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ============================================================================
 * MODAL CREAR / EDITAR COLABORADOR (COMPLETO + CONECTADO A BD)
 * ============================================================================ */
function EmployeeDialog({
  employee,
  positions,
  statuses,
  costCenters,
  roles,
  branches,
  saving,
  onSave,
  onClose,
}: {
  employee: StaffRecord | null;
  positions: string[];
  statuses: Array<{ id: string; label: string }>;
  costCenters: string[];
  roles: Array<{ id: number; name: string; display_name: string }>;
  branches: CompanyBranchOption[];
  saving: boolean;
  onSave: (data: any) => void;
  onClose: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showPass, setShowPass] = useState(false);

  const [formData, setFormData] = useState(() => ({
    name: employee?.name || '',
    initials: employee?.initials || '',
    avatar: employee?.avatar || '',
    documentType: employee?.documentType || 'DNI',
    documentNumber: employee?.documentNumber || '',
    birthDate: employee?.birthDate || '',
    gender: employee?.gender || 'male',
    email: employee?.email || '',
    phone: employee?.phone || '',
    address: employee?.address || '',
    district: employee?.district || PERU_DISTRICTS_LIMA[0],
    department: employee?.department || PERU_DEPARTMENTS[0],
    province: employee?.province || PERU_PROVINCES_LIMA[0],
    postalCode: employee?.postalCode || '',
    country: employee?.country || 'Perú',

    roleId: employee?.roleId || roles[0]?.id || 0,
    position: employee?.position || positions[0] || 'Groomer',
    license: employee?.license || '',
    salary: employee?.salary ?? 1500,
    workday: (employee?.workday || 'full') as 'full' | 'part',
    status: employee?.status || 'active',
    costCenter: employee?.costCenter || costCenters[0] || 'Operaciones',
    bankEntity: employee?.bankEntity || PERU_BANKS[0],
    bankAccount: employee?.bankAccount || '',
    specialties: employee?.specialties || ([] as string[]),
    hireDate: employee?.hireDate || new Date().toISOString().slice(0, 10),

    allBranchesAccess: employee ? employee.allBranchesAccess : true,
    branchIds: employee?.branchIds || ([] as number[]),
    agendaEnabled: employee ? employee.agendaEnabled : true,
    availability: employee?.availability || { ...DEFAULT_AVAILABILITY_FULL },

    password: '',
    confirmPassword: '',
  }));

  const [newSpecialty, setNewSpecialty] = useState('');

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatarFile(file, 240);
      setFormData((prev) => ({ ...prev, avatar: dataUrl }));
    } catch {
      toast.error('No se pudo procesar la imagen');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDistrictChange = (newDistrict: string) => {
    const postalInfo = PERU_POSTAL_CODES.find((p) => p.district === newDistrict);
    setFormData((prev) => ({
      ...prev,
      district: newDistrict,
      postalCode: postalInfo?.code || prev.postalCode,
    }));
  };

  const handleWorkdayChange = (next: 'full' | 'part') => {
    setFormData((prev) => ({
      ...prev,
      workday: next,
      availability: next === 'full' ? { ...DEFAULT_AVAILABILITY_FULL } : { ...DEFAULT_AVAILABILITY_PART },
    }));
  };

  const addSpecialty = () => {
    const v = newSpecialty.trim();
    if (v && !formData.specialties.includes(v)) {
      setFormData((prev) => ({ ...prev, specialties: [...prev.specialties, v] }));
      setNewSpecialty('');
    }
  };

  const removeSpecialty = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      specialties: prev.specialties.filter((_, i) => i !== index),
    }));
  };

  const updateAvailability = (day: string, field: keyof DayAvailability, value: any) => {
    setFormData((prev) => ({
      ...prev,
      availability: {
        ...prev.availability,
        [day]: { ...prev.availability[day], [field]: value },
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Nombre y correo electrónico son obligatorios');
      return;
    }
    if (!employee) {
      if (!formData.password || formData.password.length < 8) {
        toast.error('La contraseña debe tener al menos 8 caracteres (mayúscula, minúscula y número)');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        toast.error('Las contraseñas no coinciden');
        return;
      }
    } else if (formData.password && formData.password !== formData.confirmPassword) {
      toast.error('Las contraseñas no coinciden');
      return;
    }
    onSave(formData);
  };

  const selectClass = 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground';

  return (
    <DialogContent
      className="flex flex-col overflow-hidden p-0"
      style={{ width: '96vw', maxWidth: '1120px', maxHeight: '92vh' }}
    >
      <DialogHeader className="px-6 pt-6 pb-3 border-b border-border/60 shrink-0">
        <DialogTitle className="flex items-center gap-2 text-lg">
          <UserIcon className="h-5 w-5 text-primary" />
          {employee ? 'Editar Colaborador' : 'Nuevo Colaborador'}
        </DialogTitle>
        <DialogDescription>
          {employee
            ? 'Actualiza los datos personales, laborales, rol de acceso, unidades vehiculares y horario.'
            : 'Completa la ficha del colaborador y sus credenciales de acceso al sistema.'}
        </DialogDescription>
      </DialogHeader>

      <form id="staff-employee-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        {/* 1. INFORMACIÓN PERSONAL */}
        <div className="space-y-4">
          <h3 className="font-semibold text-base flex items-center gap-2 text-primary border-b border-border/60 pb-2">
            <IdCard className="h-4 w-4" />
            1. Información Personal
          </h3>

          {/* Foto de perfil */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border/60 bg-muted/20 p-3.5">
            {formData.avatar ? (
              <img
                src={formData.avatar}
                alt="Foto de perfil"
                className="h-16 w-16 rounded-full object-cover border-2 border-primary/40"
              />
            ) : (
              <div className="h-16 w-16 rounded-full bg-primary/15 text-primary flex items-center justify-center text-lg font-bold border border-primary/30">
                {(formData.initials || formData.name.slice(0, 2) || 'US').toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-[220px]">
              <p className="text-sm font-medium">Foto de perfil</p>
              <p className="text-xs text-muted-foreground">Se muestra en el equipo, agenda y asignaciones.</p>
              <div className="flex items-center gap-2 mt-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <Button type="button" size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
                  <Camera className="h-3.5 w-3.5 mr-1.5" />
                  {formData.avatar ? 'Cambiar foto' : 'Subir foto'}
                </Button>
                {formData.avatar && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => setFormData((p) => ({ ...p, avatar: '' }))}
                  >
                    Quitar
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
            <div style={{ gridColumn: 'span 2' }}>
              <Label htmlFor="st-name">Nombre completo *</Label>
              <Input
                id="st-name"
                className="mt-1"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="Ej: Juan Carlos Pérez López"
              />
            </div>
            <div>
              <Label htmlFor="st-initials">Iniciales</Label>
              <Input
                id="st-initials"
                className="mt-1"
                value={formData.initials}
                onChange={(e) => setFormData({ ...formData, initials: e.target.value.slice(0, 10) })}
                placeholder="JP"
              />
            </div>
            <div>
              <Label htmlFor="st-doctype">Tipo de Documento</Label>
              <select
                id="st-doctype"
                className={`mt-1 ${selectClass}`}
                value={formData.documentType}
                onChange={(e) => setFormData({ ...formData, documentType: e.target.value })}
              >
                {DOC_TYPE_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-docnum">Nro de Documento</Label>
              <Input
                id="st-docnum"
                className="mt-1"
                value={formData.documentNumber}
                onChange={(e) => setFormData({ ...formData, documentNumber: e.target.value.replace(/\s+/g, '') })}
                placeholder="Ej: 72345678"
                maxLength={20}
              />
            </div>
            <div>
              <Label htmlFor="st-birth">Fecha de Nacimiento</Label>
              <Input
                id="st-birth"
                type="date"
                className="mt-1"
                value={formData.birthDate}
                onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="st-gender">Sexo</Label>
              <select
                id="st-gender"
                className={`mt-1 ${selectClass}`}
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
              >
                {GENDER_OPTIONS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-email">Correo electrónico *</Label>
              <Input
                id="st-email"
                type="email"
                className="mt-1"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                placeholder="ejemplo@smartpet.com"
              />
            </div>
            <div>
              <Label htmlFor="st-phone">Celular asignado</Label>
              <Input
                id="st-phone"
                className="mt-1"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="987 654 321"
              />
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <Label htmlFor="st-address">Dirección</Label>
              <Input
                id="st-address"
                className="mt-1"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Ej: Av. Larco 1234"
              />
            </div>
            <div>
              <Label htmlFor="st-district">Distrito</Label>
              <select
                id="st-district"
                className={`mt-1 ${selectClass}`}
                value={formData.district}
                onChange={(e) => handleDistrictChange(e.target.value)}
              >
                {PERU_DISTRICTS_LIMA.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-dept">Departamento</Label>
              <select
                id="st-dept"
                className={`mt-1 ${selectClass}`}
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              >
                {PERU_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-prov">Provincia</Label>
              <select
                id="st-prov"
                className={`mt-1 ${selectClass}`}
                value={formData.province}
                onChange={(e) => setFormData({ ...formData, province: e.target.value })}
              >
                {PERU_PROVINCES_LIMA.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-postal">Código Postal</Label>
              <Input
                id="st-postal"
                className="mt-1 bg-muted/40"
                value={formData.postalCode}
                onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                placeholder="Auto"
              />
            </div>
          </div>
        </div>

        {/* 2. INFORMACIÓN LABORAL Y ACCESO */}
        <div className="space-y-4 pt-3 border-t border-border/60">
          <h3 className="font-semibold text-base flex items-center gap-2 text-primary border-b border-border/60 pb-2">
            <Briefcase className="h-4 w-4" />
            2. Información Laboral y Acceso al Sistema
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
            <div>
              <Label htmlFor="st-role">Rol de Acceso *</Label>
              <select
                id="st-role"
                className={`mt-1 ${selectClass}`}
                value={formData.roleId}
                onChange={(e) => setFormData({ ...formData, roleId: Number(e.target.value) })}
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.display_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-position">Cargo / Puesto *</Label>
              <select
                id="st-position"
                className={`mt-1 ${selectClass}`}
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
              >
                {positions.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-cc">Centro de Costo *</Label>
              <select
                id="st-cc"
                className={`mt-1 ${selectClass}`}
                value={formData.costCenter}
                onChange={(e) => setFormData({ ...formData, costCenter: e.target.value })}
              >
                {costCenters.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-status">Estado *</Label>
              <select
                id="st-status"
                className={`mt-1 ${selectClass}`}
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                {statuses.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-workday">Jornada *</Label>
              <select
                id="st-workday"
                className={`mt-1 ${selectClass}`}
                value={formData.workday}
                onChange={(e) => handleWorkdayChange(e.target.value as 'full' | 'part')}
              >
                {WORKDAY_TYPES.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-salary">Sueldo Base (S/)</Label>
              <Input
                id="st-salary"
                type="number"
                min="0"
                className="mt-1"
                value={formData.salary}
                onChange={(e) => setFormData({ ...formData, salary: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="st-license">Licencia de Conducir</Label>
              <Input
                id="st-license"
                className="mt-1"
                value={formData.license}
                onChange={(e) => setFormData({ ...formData, license: e.target.value })}
                placeholder="Ej: Q12345678"
              />
            </div>
            <div>
              <Label htmlFor="st-bank">Entidad Bancaria</Label>
              <select
                id="st-bank"
                className={`mt-1 ${selectClass}`}
                value={formData.bankEntity}
                onChange={(e) => setFormData({ ...formData, bankEntity: e.target.value })}
              >
                {PERU_BANKS.map((bank) => (
                  <option key={bank} value={bank}>
                    {bank}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="st-account">Nro de Cuenta</Label>
              <Input
                id="st-account"
                className="mt-1"
                value={formData.bankAccount}
                onChange={(e) => setFormData({ ...formData, bankAccount: e.target.value })}
                placeholder="Ej: 191-1234567-0-00"
              />
            </div>
          </div>

          {/* Acceso a Unidades Vehiculares (rotación diaria por defecto) */}
          <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Building2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">Acceso a Unidades Vehiculares</p>
                  <p className="text-xs text-muted-foreground">
                    Recomendado dejar «Todas las unidades» para que el equipo pueda rotar y elegir cada día en qué vehículo opera.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Label htmlFor="st-all-branches" className="text-sm cursor-pointer">
                  Todas las unidades
                </Label>
                <Switch
                  id="st-all-branches"
                  checked={formData.allBranchesAccess}
                  onCheckedChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      allBranchesAccess: v,
                      branchIds: v ? [] : branches.map((b) => b.id),
                    }))
                  }
                />
              </div>
            </div>

            {!formData.allBranchesAccess && (
              <div className="pt-2 border-t border-border/50">
                {branches.length === 0 ? (
                  <p className="text-xs text-amber-600">No hay unidades vehiculares activas configuradas.</p>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '8px',
                    }}
                  >
                    {branches.map((b) => (
                      <label key={b.id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          className="accent-cyan-600 h-4 w-4 rounded"
                          checked={formData.branchIds.includes(b.id)}
                          onChange={(e) => {
                            const on = e.target.checked;
                            setFormData((prev) => ({
                              ...prev,
                              branchIds: on
                                ? [...prev.branchIds, b.id]
                                : prev.branchIds.filter((id) => id !== b.id),
                            }));
                          }}
                        />
                        <span>{b.nombre}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Especialidades */}
          <div className="space-y-2">
            <Label>Especialidades</Label>
            <div className="flex gap-2">
              <Input
                value={newSpecialty}
                onChange={(e) => setNewSpecialty(e.target.value)}
                placeholder="Ej: Corte de razas pequeñas, Baño medicado..."
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSpecialty())}
              />
              <Button type="button" onClick={addSpecialty} variant="outline" size="icon">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {formData.specialties.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.specialties.map((s, idx) => (
                  <Badge key={idx} variant="secondary" className="pl-3 pr-1.5 py-1">
                    {s}
                    <button
                      type="button"
                      className="ml-2 text-muted-foreground hover:text-foreground"
                      onClick={() => removeSpecialty(idx)}
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3. AGENDA Y HORARIO DE TRABAJO */}
        <div className="space-y-3 pt-3 border-t border-border/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-base flex items-center gap-2 text-primary">
              <Clock className="h-4 w-4" />
              3. Agenda y Horario de Trabajo
            </h3>
            <div className="flex items-center gap-2.5">
              <Label htmlFor="st-agenda" className="text-sm font-medium cursor-pointer">
                Habilitar en agenda
              </Label>
              <Switch
                id="st-agenda"
                checked={formData.agendaEnabled}
                onCheckedChange={(v) => setFormData({ ...formData, agendaEnabled: v })}
              />
            </div>
          </div>

          {formData.agendaEnabled && (
            <div
              className="bg-muted/30 p-3 rounded-xl border border-border/50"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '10px' }}
            >
              {Object.entries(formData.availability).map(([day, schedule]) => (
                <div key={day} className="flex flex-col gap-2 p-2.5 bg-background rounded-lg border border-border/50">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-medium text-xs">{DAY_NAMES[day]}</span>
                    <Switch
                      checked={schedule.available}
                      onCheckedChange={(checked) => updateAvailability(day, 'available', checked)}
                    />
                  </div>
                  {schedule.available ? (
                    <div className="space-y-1.5">
                      <Input
                        type="time"
                        value={schedule.start}
                        onChange={(e) => updateAvailability(day, 'start', e.target.value)}
                        className="text-xs h-8 px-2"
                      />
                      <Input
                        type="time"
                        value={schedule.end}
                        onChange={(e) => updateAvailability(day, 'end', e.target.value)}
                        className="text-xs h-8 px-2"
                      />
                    </div>
                  ) : (
                    <span className="text-[11px] text-muted-foreground text-center py-2">Libre</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. SEGURIDAD */}
        <div className="space-y-3 pt-3 border-t border-border/60">
          <h3 className="font-semibold text-base flex items-center gap-2 text-primary">
            <KeyRound className="h-4 w-4" />
            4. Credenciales de Acceso
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
            <div>
              <Label htmlFor="st-pass">Contraseña {!employee && '*'}</Label>
              <div className="relative mt-1">
                <Input
                  id="st-pass"
                  type={showPass ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder={employee ? 'Dejar vacío para no cambiar' : 'Mín. 8 caracteres (A-z, 0-9)'}
                  required={!employee}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label htmlFor="st-confirm">Confirmar Contraseña {!employee && '*'}</Label>
              <Input
                id="st-confirm"
                type={showPass ? 'text' : 'password'}
                className="mt-1"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="Repita la contraseña"
                required={!employee}
              />
            </div>
          </div>
        </div>
      </form>

      <div className="flex justify-end gap-3 px-6 py-4 border-t border-border/60 bg-muted/20 shrink-0">
        <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" form="staff-employee-form" disabled={saving}>
          {saving ? 'Guardando...' : employee ? 'Guardar Cambios' : 'Crear Colaborador'}
        </Button>
      </div>
    </DialogContent>
  );
}

/* ============================================================================
 * DIÁLOGOS DE CONFIGURACIÓN: PUESTOS, CENTROS DE COSTO Y ESTADOS
 * ============================================================================ */
function ConfigDialog({ title, items, onSave, onClose }: any) {
  const [localItems, setLocalItems] = useState<string[]>([...items]);
  const [newItem, setNewItem] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const handleAdd = () => {
    if (newItem.trim() && !localItems.includes(newItem.trim())) {
      setLocalItems([...localItems, newItem.trim()]);
      setNewItem('');
    }
  };

  const handleSaveEdit = () => {
    if (editingIndex !== null && editingValue.trim()) {
      const updated = [...localItems];
      updated[editingIndex] = editingValue.trim();
      setLocalItems(updated);
      setEditingIndex(null);
      setEditingValue('');
    }
  };

  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Gestiona los elementos disponibles para asignar al equipo.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="flex gap-2">
          <Input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Nuevo elemento..."
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAdd())}
          />
          <Button type="button" onClick={handleAdd}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto">
          {localItems.map((item, index) => (
            <div key={index} className="flex items-center gap-2 p-2.5 bg-muted rounded-lg">
              {editingIndex === index ? (
                <>
                  <Input
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    className="flex-1"
                    autoFocus
                  />
                  <Button size="sm" onClick={handleSaveEdit}>
                    Guardar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditingIndex(null)}>
                    Cancelar
                  </Button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm">{item}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingIndex(index);
                      setEditingValue(item);
                    }}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setLocalItems(localItems.filter((_, i) => i !== index))}
                    className="text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              onSave(localItems);
              onClose();
            }}
          >
            Guardar Configuración
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

function StatusConfigDialog({ items, onSave, onClose }: any) {
  const [localItems, setLocalItems] = useState<Array<{ id: string; label: string }>>([...items]);
  const [newId, setNewId] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingItem, setEditingItem] = useState<{ id: string; label: string } | null>(null);

  const handleAdd = () => {
    if (newId.trim() && newLabel.trim() && !localItems.find((i) => i.id === newId.trim())) {
      setLocalItems([...localItems, { id: newId.trim(), label: newLabel.trim() }]);
      setNewId('');
      setNewLabel('');
    }
  };

  const handleSaveEdit = () => {
    if (editingIndex !== null && editingItem?.id.trim() && editingItem?.label.trim()) {
      const updated = [...localItems];
      updated[editingIndex] = editingItem;
      setLocalItems(updated);
      setEditingIndex(null);
      setEditingItem(null);
    }
  };

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle>Configurar Estados</DialogTitle>
        <DialogDescription>Gestiona los estados del personal con sus identificadores y etiquetas.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Input value={newId} onChange={(e) => setNewId(e.target.value)} placeholder="ID (ej: vacation)" />
          <Input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Etiqueta (ej: Vacaciones)" />
          <Button type="button" onClick={handleAdd} className="col-span-2">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Estado
          </Button>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto">
          {localItems.map((item, index) => (
            <div key={index} className="p-2.5 bg-muted rounded-lg">
              {editingIndex === index && editingItem ? (
                <div className="space-y-2">
                  <Input
                    value={editingItem.id}
                    onChange={(e) => setEditingItem({ ...editingItem, id: e.target.value })}
                    placeholder="ID"
                  />
                  <Input
                    value={editingItem.label}
                    onChange={(e) => setEditingItem({ ...editingItem, label: e.target.value })}
                    placeholder="Etiqueta"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveEdit} className="flex-1">
                      Guardar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingIndex(null)} className="flex-1">
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground">ID: {item.id}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingIndex(index);
                        setEditingItem({ ...item });
                      }}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setLocalItems(localItems.filter((_, i) => i !== index))}
                      className="text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              onSave(localItems);
              onClose();
            }}
          >
            Guardar Configuración
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
