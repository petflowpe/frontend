import { motion } from 'motion/react';
import { Button } from '../components/ui/button';
import type { PublicPageId } from '../components/public/PublicSiteShell';
import {
  Calendar,
  Truck,
  Stethoscope,
  Syringe,
  FlaskConical,
  ClipboardCheck,
  Check,
  Phone,
  Shield,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface MovilVetPageProps {
  onNavigate: (page: PublicPageId) => void;
  onBookAppointment?: () => void;
  embedded?: boolean;
}

export default function MovilVetPage({ onBookAppointment }: MovilVetPageProps) {
  const openBooking = () => onBookAppointment?.();

  const services = [
    {
      icon: Stethoscope,
      title: 'Consulta clínica',
      description: 'Evaluación general a domicilio con historia clínica digital.',
      includes: ['Anamnesis', 'Examen físico', 'Plan de tratamiento', 'Receta digital'],
    },
    {
      icon: Syringe,
      title: 'Vacunación',
      description: 'Esquema preventivo con registro y recordatorios automáticos.',
      includes: ['Vacuna', 'Certificado', 'Seguimiento', 'Carnet digital'],
    },
    {
      icon: FlaskConical,
      title: 'Toma de muestras',
      description: 'Laboratorio coordinado sin estrés de traslado innecesario.',
      includes: ['Hemograma', 'Bioquímica', 'Resultados online', 'Interpretación'],
    },
    {
      icon: ClipboardCheck,
      title: 'Control post-quirúrgico',
      description: 'Visita de seguimiento con protocolo de recuperación.',
      includes: ['Revisión de herida', 'Analgesia', 'Indicaciones', 'Reporte'],
    },
  ];

  return (
    <div>
      <section className="relative min-h-[82vh] flex items-end overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?w=1920&h=1080&fit=crop"
            alt="MovilVet SmartPet"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 sp-hero-veil" />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 pb-16 pt-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="max-w-2xl"
          >
            <p className="text-xs uppercase tracking-[0.24em] text-[var(--sp-gold-bright)] mb-4">Clinical Mobility</p>
            <p className="sp-brand text-4xl sm:text-5xl text-white mb-3">SmartPet</p>
            <h1 className="sp-display text-3xl sm:text-4xl text-white/95 mb-4 leading-tight">
              MovilVet a domicilio
            </h1>
            <p className="text-white/65 mb-8 max-w-lg leading-relaxed">
              Veterinaria profesional en tu domicilio. Cobertura por zona, horarios reales y confirmación inmediata.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button size="lg" className="sp-cta-primary border-0 h-12 px-8" onClick={openBooking}>
                <Calendar className="h-4 w-4 mr-2" />
                Agendar visita
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-8 border-white/30 bg-white/5 text-white hover:bg-white hover:text-[var(--sp-ink)]"
                asChild
              >
                <a href="tel:+5111234567">
                  <Phone className="h-4 w-4 mr-2" />
                  Emergencias
                </a>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="sp-grid-bg py-16 border-b border-[var(--sp-line)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid sm:grid-cols-3 gap-6">
          {[
            { icon: Truck, title: 'Unidad móvil', text: 'Equipamiento clínico listo para atención en domicilio.' },
            { icon: Clock, title: 'Ventanas reales', text: 'Disponibilidad filtrada por distrito y duración del servicio.' },
            { icon: Shield, title: 'Trazabilidad', text: 'Código de seguimiento y estado de la cita en vivo.' },
          ].map((item) => (
            <div key={item.title} className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--sp-teal)]/10 text-[var(--sp-teal)]">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-[var(--sp-ink)] mb-1">{item.title}</h3>
                <p className="text-sm text-[var(--sp-ink-soft)]/65 leading-relaxed">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs uppercase tracking-[0.22em] text-[var(--sp-gold)] mb-3">Servicios clínicos</p>
            <h2 className="sp-display text-3xl md:text-4xl text-[var(--sp-ink)]">Atención móvil</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {services.map((service, index) => (
              <motion.div
                key={service.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.06 }}
                className="rounded-xl border border-[var(--sp-line)] bg-[var(--sp-mist)] p-6 flex flex-col"
              >
                <div className="flex items-center gap-3 mb-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-md bg-[var(--sp-ink)] text-[var(--sp-gold-bright)]">
                    <service.icon className="h-5 w-5" />
                  </span>
                  <h3 className="sp-display text-xl">{service.title}</h3>
                </div>
                <p className="text-sm text-[var(--sp-ink-soft)]/70 mb-4 leading-relaxed">{service.description}</p>
                <ul className="space-y-2 mb-6 flex-1">
                  {service.includes.map((inc) => (
                    <li key={inc} className="flex items-center gap-2 text-sm text-[var(--sp-ink-soft)]/80">
                      <Check className="h-4 w-4 text-[var(--sp-teal)]" />
                      {inc}
                    </li>
                  ))}
                </ul>
                <Button className="sp-cta-primary border-0 w-full" onClick={openBooking}>
                  <Calendar className="h-4 w-4 mr-2" />
                  Agendar {service.title}
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-[var(--sp-ink)] text-white">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 className="sp-display text-3xl md:text-4xl mb-4">Programa tu visita móvil</h2>
          <p className="text-white/60 mb-8">El sistema valida cobertura y horarios antes de confirmar.</p>
          <Button size="lg" className="sp-cta-gold border-0 h-12 px-10 font-semibold" onClick={openBooking}>
            Reservar MovilVet
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </section>
    </div>
  );
}
