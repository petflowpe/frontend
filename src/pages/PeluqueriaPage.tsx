import { motion } from 'motion/react';
import { Button } from '../components/ui/button';
import type { PublicPageId } from '../components/public/PublicSiteShell';
import {
  Calendar,
  Scissors,
  Sparkles,
  ShowerHead,
  Wind,
  Check,
  Phone,
  Clock,
  Shield,
  ArrowRight,
} from 'lucide-react';

interface PeluqueriaPageProps {
  onNavigate: (page: PublicPageId) => void;
  onBookAppointment?: () => void;
  embedded?: boolean;
}

export default function PeluqueriaPage({ onBookAppointment }: PeluqueriaPageProps) {
  const handleBook = () => onBookAppointment?.();

  const services = [
    {
      icon: Scissors,
      title: 'Corte de precisión',
      description: 'Estilizado según raza, pelaje y preferencia del tutor.',
      price: 'Desde S/ 80',
      duration: '60 min',
      includes: ['Baño técnico', 'Corte', 'Peinado', 'Secado profesional'],
    },
    {
      icon: ShowerHead,
      title: 'Baño premium',
      description: 'Limpieza profunda con línea hipoalergénica dermatológica.',
      price: 'Desde S/ 50',
      duration: '45 min',
      includes: ['Champú especial', 'Acondicionador', 'Secado', 'Cepillado'],
    },
    {
      icon: Sparkles,
      title: 'Spa signature',
      description: 'Ritual de bienestar con hidratación y aroma de boutique.',
      price: 'Desde S/ 150',
      duration: '90 min',
      includes: ['Baño aromático', 'Masaje', 'Hidratación', 'Perfume'],
    },
    {
      icon: Wind,
      title: 'Deslanado técnico',
      description: 'Extracción controlada de subpelo en razas de doble capa.',
      price: 'Desde S/ 60',
      duration: '50 min',
      includes: ['Cepillado profundo', 'Baño', 'Secado', 'Acabado'],
    },
  ];

  return (
    <div>
      <section className="relative min-h-[82vh] flex items-end overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=1920&h=1080&fit=crop"
            alt="Grooming SmartPet"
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
            <p className="text-xs uppercase tracking-[0.24em] text-[var(--sp-gold-bright)] mb-4">Grooming Division</p>
            <p className="sp-brand text-4xl sm:text-5xl text-white mb-3">SmartPet</p>
            <h1 className="sp-display text-3xl sm:text-4xl text-white/95 mb-4 leading-tight">
              Peluquería de alto estándar
            </h1>
            <p className="text-white/65 mb-8 max-w-lg leading-relaxed">
              Agenda digital, productos premium y acabado de boutique. Servicio en local o a domicilio.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button size="lg" className="sp-cta-primary border-0 h-12 px-8" onClick={handleBook}>
                <Calendar className="h-4 w-4 mr-2" />
                Reservar grooming
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-8 border-white/30 bg-white/5 text-white hover:bg-white hover:text-[var(--sp-ink)]"
                asChild
              >
                <a href="tel:+5111234567">
                  <Phone className="h-4 w-4 mr-2" />
                  Llamar
                </a>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="sp-grid-bg py-16 border-b border-[var(--sp-line)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid sm:grid-cols-3 gap-6">
          {[
            { icon: Clock, title: 'Horarios flexibles', text: 'Slots en vivo según cobertura y duración real del servicio.' },
            { icon: Shield, title: 'Protocolo higiénico', text: 'Estación sanitizada entre citas y herramientas dedicadas.' },
            { icon: Sparkles, title: 'Acabado boutique', text: 'Estética cuidada sin comprometer el bienestar animal.' },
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
            <p className="text-xs uppercase tracking-[0.22em] text-[var(--sp-gold)] mb-3">Catálogo</p>
            <h2 className="sp-display text-3xl md:text-4xl text-[var(--sp-ink)]">Servicios de grooming</h2>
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
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-md bg-[var(--sp-ink)] text-[var(--sp-gold-bright)]">
                      <service.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="sp-display text-xl">{service.title}</h3>
                      <p className="text-xs text-[var(--sp-ink-soft)]/60">{service.duration}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-[var(--sp-teal)] whitespace-nowrap">{service.price}</span>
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
                <Button className="sp-cta-primary border-0 w-full" onClick={handleBook}>
                  <Calendar className="h-4 w-4 mr-2" />
                  Reservar este servicio
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-[var(--sp-ink)] text-white">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 className="sp-display text-3xl md:text-4xl mb-4">¿Listo para agendar?</h2>
          <p className="text-white/60 mb-8">Confirma disponibilidad real y recibe tu código de seguimiento.</p>
          <Button size="lg" className="sp-cta-gold border-0 h-12 px-10 font-semibold" onClick={handleBook}>
            Reservar ahora
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </section>
    </div>
  );
}
