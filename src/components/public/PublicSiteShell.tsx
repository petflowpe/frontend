import { useState } from 'react';
import { Button } from '../ui/button';
import {
  Calendar,
  Menu,
  X,
  Phone,
  PawPrint,
  LogIn,
} from 'lucide-react';

export type PublicPageId =
  | 'home'
  | 'adopcion'
  | 'paseos'
  | 'cursos'
  | 'hoteleria'
  | 'trabaja'
  | 'movilvet'
  | 'peluqueria';

const NAV_ITEMS: { id: PublicPageId | 'tienda' | 'afiliaciones'; label: string; page?: PublicPageId }[] = [
  { id: 'home', label: 'Inicio', page: 'home' },
  { id: 'movilvet', label: 'MovilVet', page: 'movilvet' },
  { id: 'peluqueria', label: 'Peluquería', page: 'peluqueria' },
  { id: 'hoteleria', label: 'Hotelería', page: 'hoteleria' },
  { id: 'adopcion', label: 'Adopción', page: 'adopcion' },
  { id: 'paseos', label: 'Paseos', page: 'paseos' },
  { id: 'cursos', label: 'Cursos', page: 'cursos' },
  { id: 'trabaja', label: 'Carreras', page: 'trabaja' },
];

interface PublicSiteShellProps {
  currentPage: PublicPageId;
  onNavigate: (page: PublicPageId) => void;
  onBookAppointment: () => void;
  onLogin?: () => void;
  showLogin?: boolean;
  children: React.ReactNode;
}

export function PublicSiteShell({
  currentPage,
  onNavigate,
  onBookAppointment,
  onLogin,
  showLogin = true,
  children,
}: PublicSiteShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (page: PublicPageId) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="sp-public min-h-screen flex flex-col">
      <header className="sp-nav fixed top-0 inset-x-0 z-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => go('home')}
              className="flex items-center gap-2.5 group"
              aria-label="SmartPet inicio"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--sp-ink)] text-[var(--sp-gold-bright)]">
                <PawPrint className="h-4.5 w-4.5" />
              </span>
              <span className="sp-brand text-xl text-[var(--sp-ink)] group-hover:text-[var(--sp-teal)] transition-colors">
                SmartPet
              </span>
            </button>

            <nav className="hidden xl:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active = item.page === currentPage;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => item.page && go(item.page)}
                    className={`px-3 py-1.5 text-[13px] font-medium tracking-wide transition-colors ${
                      active
                        ? 'text-[var(--sp-teal)]'
                        : 'text-[var(--sp-ink-soft)]/75 hover:text-[var(--sp-ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <a
                href="tel:+5111234567"
                className="hidden lg:flex items-center gap-2 text-xs font-medium text-[var(--sp-ink-soft)]/70 hover:text-[var(--sp-teal)]"
              >
                <Phone className="h-3.5 w-3.5" />
                +51 (1) 123-4567
              </a>
              {showLogin && onLogin && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLogin}
                  className="hidden sm:inline-flex text-[var(--sp-ink-soft)]"
                >
                  <LogIn className="h-4 w-4 mr-1.5" />
                  Ingresar
                </Button>
              )}
              <Button size="sm" className="sp-cta-primary border-0" onClick={onBookAppointment}>
                <Calendar className="h-4 w-4 mr-1.5" />
                Reservar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="xl:hidden"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Menú"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>

          {mobileOpen && (
            <div className="xl:hidden border-t border-[var(--sp-line)] py-3 pb-4">
              <div className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => item.page && go(item.page)}
                    className={`text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                      item.page === currentPage
                        ? 'bg-[var(--sp-teal)]/10 text-[var(--sp-teal)]'
                        : 'text-[var(--sp-ink-soft)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 pt-16">{children}</main>

      <footer className="sp-footer mt-auto">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
          <div className="grid gap-10 md:grid-cols-3">
            <div>
              <div className="sp-brand text-2xl text-white mb-3">SmartPet</div>
              <p className="text-sm text-white/60 leading-relaxed max-w-sm">
                Plataforma integral de cuidado animal. Reservas inteligentes, atención móvil y experiencia premium.
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--sp-gold)] mb-4">Operaciones</p>
              <ul className="space-y-2 text-sm text-white/70">
                <li>
                  <button type="button" className="hover:text-white" onClick={() => go('movilvet')}>
                    MovilVet a domicilio
                  </button>
                </li>
                <li>
                  <button type="button" className="hover:text-white" onClick={() => go('peluqueria')}>
                    Grooming premium
                  </button>
                </li>
                <li>
                  <button type="button" className="hover:text-white" onClick={onBookAppointment}>
                    Reservar cita online
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--sp-gold)] mb-4">Contacto</p>
              <ul className="space-y-2 text-sm text-white/70">
                <li>+51 (1) 123-4567</li>
                <li>contacto@smartpet.pe</li>
                <li>Lima, Perú · Atención 24/7</li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-3 text-xs text-white/40">
            <span>© {new Date().getFullYear()} SmartPet. Todos los derechos reservados.</span>
            <span className="tracking-wide">Care Technology · Corporate Standard</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
