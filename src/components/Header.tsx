import { useState } from 'react';
import {
  Moon,
  Sun,
  Search,
  Settings2,
  UserRound,
  ChevronDown,
  LogOut,
  Menu,
  Monitor,
  Palette,
  Rows3,
} from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { NotificationCenter } from './NotificationCenter';
import { UserProfileModal } from './UserProfileModal';
import { toast } from 'sonner';
import { getNavLabel } from '../config/navigation';
import {
  useAppearance,
  PALETTE_OPTIONS,
  type Density,
} from '../context/AppearanceContext';
import type { Theme } from '../utils/theme';

interface HeaderProps {
  activeTab: string;
  setActiveTab?: (tab: string) => void;
  onSearchOpen?: () => void;
  currentUser?: any;
  onSearchClick?: () => void;
  onLogout?: () => void;
  onMenuClick?: () => void;
  onProfileUpdated?: (profile: { name?: string; email?: string; avatar_url?: string }) => void;
}

const PAGE_DESCRIPTIONS: Record<string, string> = {
  dashboard: 'Indicadores operativos y actividad del día',
  appointments: 'Programa y gestiona las citas de tus clientes',
  calendar: 'Agenda visual por móvil y franja horaria',
  confirmation: 'Confirmaciones y recordatorios',
  clients: 'Base de clientes y contacto',
  pets: 'Perfiles e historial clínico',
  services: 'Catálogo de servicios y precios',
  products: 'Catálogo, stock y alertas',
  inventory: 'Catálogo, stock y alertas',
  purchases: 'Órdenes de compra y proveedores',
  vehicles: 'Flota, mantenimiento y cobertura',
  routes: 'Planificación de rutas móviles',
  invoicing: 'Comprobantes emitidos',
  payments: 'Cobros y métodos de pago',
  staff: 'Usuarios, roles y equipo',
  'cash-register': 'Cierre de caja por unidad',
  kardex: 'Movimientos de inventario',
  financial: 'KPIs y gestión financiera',
  accounting: 'Contabilidad y configuración',
  exports: 'Informes exportables',
  reports: 'Reportes de rendimiento',
  notifications: 'Alertas del sistema',
  settings: 'Parámetros de la plataforma',
  companies: 'Empresas y multi-sede',
  reviews: 'Valoraciones de clientes',
  analytics: 'Analytics e inteligencia',
  treasury: 'Tesorería y liquidez',
  'operations-center': 'Centro de control operativo',
  'vet-clinic-portal': 'Portal público de reservas',
};

export function Header({
  activeTab,
  setActiveTab,
  onSearchOpen,
  currentUser,
  onLogout,
  onMenuClick,
  onProfileUpdated,
}: HeaderProps) {
  const { mode, setMode, palette, setPalette, density, setDensity } = useAppearance();
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const title = getNavLabel(activeTab) || 'VetFlow';
  const description = PAGE_DESCRIPTIONS[activeTab] || 'Plataforma de gestión veterinaria y grooming';

  const handleViewNotificationDetails = (notification: any) => {
    if (!notification || typeof notification !== 'object') return;
    const type = notification.type ? String(notification.type).toLowerCase().trim() : 'unknown';
    if (notification.relatedModule && setActiveTab) {
      setActiveTab(notification.relatedModule);
    }
    switch (type) {
      case 'appointment':
        if (setActiveTab && !notification.relatedModule) setActiveTab('appointments');
        toast.info('Mostrando detalles de la cita', { description: notification.title });
        break;
      case 'payment':
      case 'financial':
        if (setActiveTab && !notification.relatedModule) setActiveTab('payments');
        toast.info('Mostrando detalles del pago', { description: notification.title });
        break;
      case 'inventory':
        if (setActiveTab && !notification.relatedModule) setActiveTab('products');
        toast.info('Abriendo productos e inventario', { description: notification.title });
        break;
      default:
        toast.info('Ver detalles', { description: notification.title });
    }
  };

  return (
    <header
      className="sticky top-0 z-50 border-b border-border bg-card/90 backdrop-blur-md supports-[backdrop-filter]:bg-card/75"
      style={{ minHeight: 'var(--vf-header-h)' }}
    >
      <div className="flex items-center justify-between h-[var(--vf-header-h)] px-3 sm:px-5 gap-2">
        <Button variant="ghost" size="sm" className="md:hidden shrink-0" onClick={onMenuClick} aria-label="Abrir menú">
          <Menu className="h-5 w-5" />
        </Button>

        <div className="flex-1 min-w-0 mr-1 max-w-[min(100%,20rem)] lg:max-w-md">
          <h1 className="vf-page-title text-base sm:text-lg truncate">{title}</h1>
          <p className="text-[11px] sm:text-xs text-muted-foreground truncate mt-0.5">{description}</p>
        </div>

        <div className="hidden lg:flex flex-1 max-w-md mx-2">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Buscar… (Ctrl+K)"
              className="pl-10 bg-muted/50 border-border cursor-pointer"
              onClick={onSearchOpen}
              readOnly
            />
          </div>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={onSearchOpen} aria-label="Buscar">
            <Search className="h-4 w-4" />
          </Button>

          <NotificationCenter
            onViewAll={() => setActiveTab?.('notifications')}
            onViewDetails={handleViewNotificationDetails}
          />

          <LanguageSelector authenticated={!!currentUser} />

          {/* Apariencia: modo + paleta + densidad */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" aria-label="Apariencia" className="rounded-lg">
                {mode === 'light' && <Sun className="h-4 w-4 text-amber-500" />}
                {mode === 'dark' && <Moon className="h-4 w-4 text-primary" />}
                {mode === 'system' && <Monitor className="h-4 w-4 text-muted-foreground" />}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-3" align="end">
              <p className="px-1 pb-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5" /> Modo
              </p>
              <div className="grid grid-cols-3 gap-1 mb-3">
                {([
                  ['light', 'Claro', Sun],
                  ['dark', 'Oscuro', Moon],
                  ['system', 'Auto', Monitor],
                ] as [Theme, string, typeof Sun][]).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    className={`flex flex-col items-center gap-1 rounded-lg px-2 py-2 text-xs transition-colors ${
                      mode === id
                        ? 'bg-primary/15 text-primary ring-1 ring-primary/30'
                        : 'text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>

              <p className="px-1 pb-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5" /> Paleta
              </p>
              <div className="grid grid-cols-4 gap-1.5 mb-3">
                {PALETTE_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    title={p.label}
                    onClick={() => setPalette(p.id)}
                    className={`h-8 rounded-lg border transition-all ${
                      palette === p.id ? 'ring-2 ring-offset-2 ring-offset-background ring-primary scale-105' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ background: p.swatch }}
                    aria-label={p.label}
                  />
                ))}
              </div>

              <p className="px-1 pb-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Rows3 className="h-3.5 w-3.5" /> Densidad
              </p>
              <div className="grid grid-cols-3 gap-1">
                {([
                  ['compact', 'Compacta'],
                  ['comfortable', 'Cómoda'],
                  ['spacious', 'Amplia'],
                ] as [Density, string][]).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDensity(id)}
                    className={`rounded-lg px-2 py-2 text-[11px] font-medium transition-colors ${
                      density === id
                        ? 'bg-primary/15 text-primary ring-1 ring-primary/30'
                        : 'text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          <Popover open={userMenuOpen} onOpenChange={setUserMenuOpen}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="flex items-center gap-1.5">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center overflow-hidden">
                  {currentUser?.avatar_url ? (
                    <img src={currentUser.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <UserRound className="h-4 w-4 text-primary-foreground" />
                  )}
                </div>
                <ChevronDown className="h-3 w-3 text-muted-foreground hidden sm:block" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-0" align="end">
              <div className="p-4 border-b border-border">
                <p className="font-medium truncate">{currentUser?.name || 'Usuario'}</p>
                <p className="text-sm text-muted-foreground truncate">{currentUser?.email || ''}</p>
                <p className="text-xs text-muted-foreground mt-1 capitalize">
                  {currentUser?.role_display || currentUser?.role || 'Sin rol'}
                </p>
              </div>
              <div className="p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setProfileModalOpen(true);
                  }}
                >
                  <UserRound className="h-4 w-4 mr-2" />
                  Mi Perfil
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => setActiveTab?.('settings')}
                >
                  <Settings2 className="h-4 w-4 mr-2" />
                  Configuración
                </Button>
                <div className="border-t border-border my-2" />
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={onLogout}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Cerrar Sesión
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <UserProfileModal
        open={profileModalOpen}
        onOpenChange={setProfileModalOpen}
        onProfileUpdated={onProfileUpdated}
      />
    </header>
  );
}
