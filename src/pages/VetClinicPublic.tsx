import { useState, useEffect } from 'react';
import { fetchPortalBookingConfig } from '../utils/api/publicBooking';
import { motion } from 'motion/react';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import { AuthModal } from '../components/auth/AuthModal';
import { ClientPortal } from '../components/client/ClientPortal';
import { AppointmentBooking } from '../components/public/AppointmentBooking';
import { PublicSiteShell, type PublicPageId } from '../components/public/PublicSiteShell';
import {
  Stethoscope,
  Scissors,
  Hotel,
  Heart,
  PawPrint,
  ArrowRight,
  Calendar,
  Shield,
  Truck,
  Sparkles,
} from 'lucide-react';
import AdopcionPage from './AdopcionPage';
import PaseosPage from './PaseosPage';
import CursosPage from './CursosPage';
import HoteleriaPage from './HoteleriaPage';
import TrabajaPage from './TrabajaPage';
import MovilVetPage from './MovilVetPage';
import PeluqueriaPage from './PeluqueriaPage';

export default function VetClinicPublic() {
  const { isAuthenticated } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode] = useState<'login' | 'register'>('login');
  const [showClientPortal, setShowClientPortal] = useState(false);
  const [showGuestBooking, setShowGuestBooking] = useState(false);
  const [guestBookingEnabled, setGuestBookingEnabled] = useState<boolean | null>(null);
  const [currentPage, setCurrentPage] = useState<PublicPageId>('home');

  useEffect(() => {
    fetchPortalBookingConfig()
      .then((cfg) => {
        const settings = cfg.portal_settings;
        if (settings?.registered_only) {
          setGuestBookingEnabled(false);
        } else {
          setGuestBookingEnabled(settings?.guest_booking_enabled !== false);
        }
      })
      .catch(() => setGuestBookingEnabled(true));
  }, []);

  const handleBookAppointment = () => {
    if (isAuthenticated) {
      setShowClientPortal(true);
      return;
    }
    if (guestBookingEnabled !== false) {
      setShowGuestBooking(true);
      return;
    }
    setShowAuthModal(true);
  };

  const handleAuthSuccess = () => {
    setShowAuthModal(false);
    setShowClientPortal(true);
  };

  const bookingOverlays = (
    <>
      {showAuthModal && (
        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          onSuccess={handleAuthSuccess}
          onGuestBook={
            guestBookingEnabled !== false
              ? () => {
                  setShowAuthModal(false);
                  setShowGuestBooking(true);
                }
              : undefined
          }
          defaultMode={authMode}
        />
      )}
      <AppointmentBooking
        isOpen={showGuestBooking}
        onClose={() => setShowGuestBooking(false)}
        currentUser={{ id: 'guest', name: 'Invitado', email: '' }}
      />
    </>
  );

  if (isAuthenticated && showClientPortal) {
    return <ClientPortal onNavigatePublic={setCurrentPage} />;
  }

  const pillars = [
    {
      title: 'MovilVet',
      desc: 'Consulta veterinaria a domicilio con protocolo clínico y seguimiento digital.',
      icon: Truck,
      page: 'movilvet' as const,
      image: 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?w=1200&h=800&fit=crop',
    },
    {
      title: 'Peluquería',
      desc: 'Grooming premium con agenda en tiempo real y especialistas certificados.',
      icon: Scissors,
      page: 'peluqueria' as const,
      image: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=1200&h=800&fit=crop',
    },
    {
      title: 'Hotelería',
      desc: 'Estadía supervisada con reportes y estándares de bienestar corporativo.',
      icon: Hotel,
      page: 'hoteleria' as const,
      image: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=1200&h=800&fit=crop',
    },
  ];

  let pageContent: React.ReactNode = null;

  if (currentPage === 'adopcion') {
    pageContent = <AdopcionPage onNavigate={setCurrentPage} embedded onBookAppointment={handleBookAppointment} />;
  } else if (currentPage === 'paseos') {
    pageContent = <PaseosPage onNavigate={setCurrentPage} embedded onBookAppointment={handleBookAppointment} />;
  } else if (currentPage === 'cursos') {
    pageContent = <CursosPage onNavigate={setCurrentPage} embedded onBookAppointment={handleBookAppointment} />;
  } else if (currentPage === 'hoteleria') {
    pageContent = <HoteleriaPage onNavigate={setCurrentPage} embedded onBookAppointment={handleBookAppointment} />;
  } else if (currentPage === 'trabaja') {
    pageContent = <TrabajaPage onNavigate={setCurrentPage} embedded />;
  } else if (currentPage === 'movilvet') {
    pageContent = <MovilVetPage onNavigate={setCurrentPage} onBookAppointment={handleBookAppointment} embedded />;
  } else if (currentPage === 'peluqueria') {
    pageContent = <PeluqueriaPage onNavigate={setCurrentPage} onBookAppointment={handleBookAppointment} embedded />;
  } else {
    pageContent = (
      <>
        {/* Hero — una sola composición */}
        <section className="relative min-h-[88vh] flex items-end overflow-hidden">
          <div className="absolute inset-0">
            <img
              src="https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=1920&h=1080&fit=crop"
              alt="Cuidado premium SmartPet"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 sp-hero-veil" />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 pb-20 pt-28">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-3xl"
            >
              <p className="sp-brand text-4xl sm:text-5xl md:text-6xl text-white mb-5">SmartPet</p>
              <h1 className="sp-display text-3xl sm:text-4xl md:text-5xl text-white/95 leading-[1.1] mb-5">
                Cuidado animal de estándar corporativo
              </h1>
              <p className="text-base sm:text-lg text-white/70 max-w-xl mb-8 leading-relaxed">
                Reserva online en minutos. Tecnología clínica, grooming de lujo y atención móvil con control total.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button size="lg" className="sp-cta-primary border-0 h-12 px-8 text-base" onClick={handleBookAppointment}>
                  <Calendar className="h-4 w-4 mr-2" />
                  Reservar cita
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 px-8 text-base border-white/35 bg-white/5 text-white hover:bg-white hover:text-[var(--sp-ink)]"
                  onClick={() => setCurrentPage('peluqueria')}
                >
                  Explorar servicios
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Operativa */}
        <section className="sp-grid-bg py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[var(--sp-gold)] mb-3">Flujo operativo</p>
                <h2 className="sp-display text-3xl md:text-4xl text-[var(--sp-ink)]">Servicios listos para reservar</h2>
              </div>
              <p className="text-sm text-[var(--sp-ink-soft)]/70 max-w-md">
                Selecciona el servicio, confirma horario disponible y recibe código de seguimiento al instante.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {pillars.map((item, i) => (
                <motion.button
                  key={item.page}
                  type="button"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  onClick={() => setCurrentPage(item.page)}
                  className="group text-left overflow-hidden rounded-xl border border-[var(--sp-line)] bg-white shadow-sm hover:shadow-xl transition-all"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[var(--sp-ink)]/70 to-transparent" />
                    <span className="absolute bottom-4 left-4 flex h-10 w-10 items-center justify-center rounded-md bg-white/95 text-[var(--sp-teal)]">
                      <item.icon className="h-5 w-5" />
                    </span>
                  </div>
                  <div className="p-6">
                    <h3 className="sp-display text-xl mb-2">{item.title}</h3>
                    <p className="text-sm text-[var(--sp-ink-soft)]/70 leading-relaxed mb-4">{item.desc}</p>
                    <span className="inline-flex items-center text-sm font-semibold text-[var(--sp-teal)]">
                      Ver detalle
                      <ArrowRight className="h-4 w-4 ml-1.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* Confianza */}
        <section className="py-16 bg-[var(--sp-ink)] text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 grid sm:grid-cols-3 gap-8">
            {[
              { icon: Shield, title: 'Protocolo clínico', text: 'Profesionales certificados y trazabilidad de cada visita.' },
              { icon: Sparkles, title: 'Experiencia premium', text: 'Materiales, higiene y atención con estándar hotelero.' },
              { icon: Stethoscope, title: 'Agenda inteligente', text: 'Disponibilidad en vivo y confirmación automática.' },
            ].map((f) => (
              <div key={f.title} className="flex gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[var(--sp-teal)]/20 text-[var(--sp-gold-bright)]">
                  <f.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">{f.title}</h3>
                  <p className="text-sm text-white/55 leading-relaxed">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Más ecosistema */}
        <section className="py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <p className="text-xs uppercase tracking-[0.22em] text-[var(--sp-gold)] mb-3">Ecosistema</p>
            <h2 className="sp-display text-3xl mb-10">Más allá de la consulta</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { title: 'Adopción', page: 'adopcion' as const, icon: Heart },
                { title: 'Paseos', page: 'paseos' as const, icon: PawPrint },
                { title: 'Cursos', page: 'cursos' as const, icon: Sparkles },
                { title: 'Carreras', page: 'trabaja' as const, icon: ArrowRight },
              ].map((item) => (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => setCurrentPage(item.page)}
                  className="sp-panel rounded-xl p-5 text-left hover:border-[var(--sp-teal)]/40 transition-colors"
                >
                  <item.icon className="h-5 w-5 text-[var(--sp-teal)] mb-3" />
                  <div className="font-semibold">{item.title}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="relative py-24 overflow-hidden">
          <div className="absolute inset-0 bg-[var(--sp-teal-deep)]" />
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_20%_50%,#d4b483,transparent_45%)]" />
          <div className="relative mx-auto max-w-3xl px-4 text-center text-white">
            <h2 className="sp-display text-3xl md:text-5xl mb-4">Agenda en menos de un minuto</h2>
            <p className="text-white/70 mb-8">Sin formularios eternos. Elige servicio, horario y confirma.</p>
            <Button size="lg" className="sp-cta-gold border-0 h-12 px-10 font-semibold" onClick={handleBookAppointment}>
              <Calendar className="h-4 w-4 mr-2" />
              Reservar ahora
            </Button>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PublicSiteShell
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        onBookAppointment={handleBookAppointment}
        onLogin={() => setShowAuthModal(true)}
        showLogin={!isAuthenticated}
      >
        {pageContent}
      </PublicSiteShell>
      {bookingOverlays}
    </>
  );
}
