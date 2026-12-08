import { Calendar, CheckCircle, Repeat, AlertCircle, Clock } from 'lucide-react';
import { Appointment } from '../../hooks/useAppointments';
import { KpiStatCard } from '../layout/KpiStatCard';
import { getAppointmentDateOnly } from '../calendar/calendarDateUtils';

interface AppointmentStatsProps {
  appointments: Appointment[];
}

export function AppointmentStats({ appointments }: AppointmentStatsProps) {
  const today = new Date().toLocaleDateString('en-CA');
  const todayAppointments = appointments.filter(
    (apt) => getAppointmentDateOnly(apt.date) === today
  );
  const completedToday = todayAppointments.filter((apt) => apt.status === 'completed').length;
  const inProgressToday = todayAppointments.filter((apt) => apt.status === 'in-progress').length;
  const pendingOrConfirmed = todayAppointments.filter(
    (apt) => apt.status === 'pending' || apt.status === 'confirmed'
  ).length;
  const recurringCount = appointments.filter((apt) => apt.recurring).length;

  return (
    <div className="vf-kpi-grid">
      <KpiStatCard label="Total hoy" value={todayAppointments.length} icon={Calendar} hint="Citas del día" />
      <KpiStatCard
        label="Pend. / confirmadas"
        value={pendingOrConfirmed}
        icon={Clock}
        hint="Por atender hoy"
      />
      <KpiStatCard label="Completadas" value={completedToday} icon={CheckCircle} hint="Hoy" />
      <KpiStatCard label="En progreso" value={inProgressToday} icon={AlertCircle} hint="En curso" />
      <KpiStatCard label="Recurrentes" value={recurringCount} icon={Repeat} hint="Series activas" />
    </div>
  );
}
