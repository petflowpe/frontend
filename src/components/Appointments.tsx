import { useState, useEffect } from 'react';
import { Calendar, Plus, History, Copy } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import { Separator } from './ui/separator';
import { Checkbox } from './ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { setPendingAction, getPendingAction, clearPendingAction, goToCashCollect } from '../utils/navigationBridge';
import { useAppointments } from '../hooks/useAppointments';
import { useClients } from '../hooks/useClients';
import { useProducts } from '../hooks/useProducts';
import { useServices } from '../hooks/useServices';
import { useVehicles } from '../hooks/useVehicles';
import { NewAppointmentDialog } from './appointments/NewAppointmentDialog';
import { RescheduleDialog } from './appointments/RescheduleDialog';
import { AppointmentCard } from './appointments/AppointmentCard';
import { AppointmentFilters } from './appointments/AppointmentFilters';
import { AppointmentStats } from './appointments/AppointmentStats';
import { RecurringSeriesDialog } from './appointments/RecurringSeriesDialog';
import { EditRecurringSeriesDialog } from './appointments/EditRecurringSeriesDialog';
import { Tooltip } from './ui/tooltip';
import { setupNotificationChecker } from '../services/notificationService';
import { apiClient } from '../utils/api/client';
import { getAppointmentDateOnly } from './calendar/calendarDateUtils';
import { matchesBookingSourceFilter } from '../utils/bookingSourceHelpers';
import { IssueDocumentDialog } from './appointments/IssueDocumentDialog';
import { DocumentCorrectionDialog } from './appointments/DocumentCorrectionDialog';
import { PageContainer } from './layout/PageContainer';
import { PageHeader } from './layout/PageHeader';
import { getAppointmentBlockClasses, getStatusLabel } from './calendar/calendarAppointmentStyles';

// Días de la semana
const weekDays = [
  { id: 'monday', name: 'Lunes', short: 'Lun' },
  { id: 'tuesday', name: 'Martes', short: 'Mar' },
  { id: 'wednesday', name: 'Miércoles', short: 'Mié' },
  { id: 'thursday', name: 'Jueves', short: 'Jue' },
  { id: 'friday', name: 'Viernes', short: 'Vie' },
  { id: 'saturday', name: 'Sábado', short: 'Sáb' },
  { id: 'sunday', name: 'Domingo', short: 'Dom' }
];

export function Appointments() {
  const { products } = useProducts();
  const { services } = useServices();
  const { vehicles, loading: loadingVehicles } = useVehicles();
  const {
    appointments,
    loading: loadingAppointments,
    refreshAppointments: fetchAppointments,
    createAppointment,
    updateAppointment,
    changeAppointmentStatus,
    confirmAppointment,
    sendAppointmentReminder,
  } = useAppointments();
  const { clients, loading: loadingClients } = useClients();
  
  // Alias para mantener compatibilidad con código existente
  const servicesDatabase = services;
  const productsDatabase = products;
  const vehiclesDatabase = vehicles; // Ahora usamos los vehículos de la BD

  const [showNewAppointment, setShowNewAppointment] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [showNewClientDialog, setShowNewClientDialog] = useState(false);
  const [newClientCreated, setNewClientCreated] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('week');
  const [vehicleFilter, setVehicleFilter] = useState('all');
  const [groomerFilter, setGroomerFilter] = useState('all');
  const [petFilter, setPetFilter] = useState('all');
  const [bookingSourceFilter, setBookingSourceFilter] = useState('all');
  const [activeMainTab, setActiveMainTab] = useState('appointments');

  // Estados para historial y clonación
  const [showHistory, setShowHistory] = useState(false);
  const [selectedHistoryClient, setSelectedHistoryClient] = useState<any>(null);
  const [showCloneDialog, setShowCloneDialog] = useState(false);
  const [appointmentToClone, setAppointmentToClone] = useState<any>(null);
  
  // Estados para reprogramación
  const [showRescheduleDialog, setShowRescheduleDialog] = useState(false);
  const [appointmentToReschedule, setAppointmentToReschedule] = useState<any>(null);
  
  // Estados para series recurrentes
  const [showRecurringSeriesDialog, setShowRecurringSeriesDialog] = useState(false);
  const [showEditRecurringSeriesDialog, setShowEditRecurringSeriesDialog] = useState(false);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | undefined>();
  const [issueDocOpen, setIssueDocOpen] = useState(false);
  const [appointmentToInvoice, setAppointmentToInvoice] = useState<any>(null);
  const [correctDocOpen, setCorrectDocOpen] = useState(false);
  const [appointmentToCorrect, setAppointmentToCorrect] = useState<any>(null);
  
  // Estados de loading para acciones
  const [completingAppointment, setCompletingAppointment] = useState<string | null>(null);
  const [cancellingAppointment, setCancellingAppointment] = useState<string | null>(null);
  const [cloningAppointment, setCloningAppointment] = useState(false);
  const [sendingReminder, setSendingReminder] = useState<string | null>(null);

  const [newAppointmentInitialPet, setNewAppointmentInitialPet] = useState<{ petId?: string; clientId?: string; petName?: string; ownerName?: string } | null>(null);
  const [newAppointmentInitialClient, setNewAppointmentInitialClient] = useState<{ clientId?: string; clientDocument?: string; clientName?: string } | null>(null);

  // Initial fetch
  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    const pending = getPendingAction('appointments');
    if (!pending) return;
    if (pending.action === 'focus_pet') {
      const petId = String(pending.payload?.petId || '');
      if (petId) {
        setPetFilter(petId);
        if (pending.payload?.petName) {
          toast.info(`Filtrando citas de ${pending.payload.petName}`);
        }
      }
      clearPendingAction();
      return;
    }
    if (pending.action === 'new_appointment_with_pet') {
      setShowNewAppointment(true);
      setNewAppointmentInitialPet(pending.payload || null);
      clearPendingAction();
      return;
    }
    if (pending.action === 'new_appointment_with_client') {
      setShowNewAppointment(true);
      setNewAppointmentInitialClient(pending.payload || null);
      clearPendingAction();
    }
  }, []);

  // Configurar verificador de notificaciones automáticas
  useEffect(() => {
    if (appointments && appointments.length > 0) {
      const cleanup = setupNotificationChecker(
        appointments,
        {
          reminderHours: 24,
          confirmationEnabled: true,
          autoConfirm: false, // Cambiar a true para auto-confirmar
        },
        60 // Verificar cada hora
      );

      return cleanup;
    }
  }, [appointments]);

  const handleGenerateInvoice = (appointment: any) => {
    setAppointmentToInvoice(appointment);
    setIssueDocOpen(true);
  };

  const handleCorrectDocument = (appointment: any) => {
    setAppointmentToCorrect(appointment);
    setCorrectDocOpen(true);
  };

  const handleCloneAppointment = (appointment: any) => {
    setAppointmentToClone(appointment);
    setShowCloneDialog(true);
  };

  const executeClone = async () => {
    if (!appointmentToClone) return;

    setCloningAppointment(true);
    try {
      // Remove props that will be auto-generated or reset
      const { id, createdAt, ...rest } = appointmentToClone;

      const clonedAppointment = {
        ...rest,
        status: 'pending',
        invoiced: false,
        reminderSent: false
      };

      // Usar createAppointment del hook que persiste al servidor
      await createAppointment(clonedAppointment);
      
      setShowCloneDialog(false);
      setAppointmentToClone(null);
      
      toast.success('Cita clonada exitosamente', {
        description: 'Se ha creado una nueva cita con los mismos datos'
      });
    } catch (error) {
      toast.error('Error al clonar la cita', {
        description: 'No se pudo crear la copia de la cita. Por favor, intenta nuevamente.'
      });
    } finally {
      setCloningAppointment(false);
    }
  };

  const handleReschedule = (appointment: any) => {
    setAppointmentToReschedule(appointment);
    setShowRescheduleDialog(true);
  };

  const handleViewRecurringSeries = (appointment: any) => {
    const seriesId = appointment.recurrenceSeriesId || appointment.recurrenceInfo?.parentId || appointment.id;
    setSelectedSeriesId(seriesId);
    setShowRecurringSeriesDialog(true);
  };

  const handleEditRecurringSeries = (seriesId: string) => {
    setSelectedSeriesId(seriesId);
    setShowEditRecurringSeriesDialog(true);
  };

  const handleDeleteRecurringSeries = async (seriesId: string) => {
    try {
      // Cancelar todas las citas de la serie que no estén completadas
      const seriesAppointments = (appointments || []).filter(apt => 
        apt.recurring && 
        (apt.recurrenceSeriesId === seriesId || apt.recurrenceInfo?.parentId === seriesId) &&
        apt.status !== 'completed'
      );

      await Promise.all(
        seriesAppointments.map(apt => updateAppointment(apt.id, { status: 'cancelled' }))
      );

      toast.success('Serie eliminada', {
        description: `Se cancelaron ${seriesAppointments.length} citas de la serie`
      });

      fetchAppointments();
    } catch (error: any) {
      toast.error('Error al eliminar la serie', {
        description: error.message || 'No se pudo eliminar la serie. Por favor, intenta nuevamente.'
      });
    }
  };

  const handleViewSeriesAppointments = (seriesId: string) => {
    // Filtrar citas de la serie y actualizar filtros
    const seriesAppointments = (appointments || []).filter(apt => 
      apt.recurring && 
      (apt.recurrenceSeriesId === seriesId || apt.recurrenceInfo?.parentId === seriesId)
    );
    
    toast.info(`Serie con ${seriesAppointments.length} citas`, {
      description: 'Usa los filtros para ver todas las citas de esta serie'
    });
  };

  const handleMarkAsCompleted = async (appointmentId: string) => {
    const appointment = appointments.find(apt => apt.id === appointmentId);
    if (!appointment) return;

    setCompletingAppointment(appointmentId);
    try {
      // El backend descuenta stock (ítems producto + insumos del servicio) al pasar a Completada
      await updateAppointment(appointmentId, { status: 'completed' });

      toast.success('Cita completada correctamente', {
        description: `La cita de ${appointment.pet || appointment.petName} ha sido marcada como completada`,
        action: {
          label: 'Cobrar en Caja',
          onClick: () => goToCashCollect(appointmentId, true),
        },
      });
    } catch (error) {
      toast.error('Error al completar la cita', {
        description: 'No se pudo actualizar el estado de la cita. Por favor, intenta nuevamente.'
      });
    } finally {
      setCompletingAppointment(null);
    }
  };

  const handleCollectPayment = (appointment: any) => {
    goToCashCollect(appointment.id, true);
  };

  const handleSendReminder = async (appointmentId: string) => {
    setSendingReminder(appointmentId);
    try {
      await sendAppointmentReminder(appointmentId);
      toast.success('Recordatorio registrado');
    } catch {
      toast.error('No se pudo enviar el recordatorio');
    } finally {
      setSendingReminder(null);
    }
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    setCancellingAppointment(appointmentId);
    try {
      await changeAppointmentStatus(appointmentId, 'Cancelada', 'Cancelada por el usuario');
      toast.success('Cita cancelada', {
        description: 'La cita ha sido cancelada correctamente'
      });
    } catch (error) {
      toast.error('Error al cancelar la cita', {
        description: 'No se pudo cancelar la cita. Por favor, intenta nuevamente.'
      });
    } finally {
      setCancellingAppointment(null);
    }
  };

  const getStatusColor = (status: string) => getAppointmentBlockClasses(status);
  const getStatusText = (status: string) => getStatusLabel(status);

  const filteredAppointments = (appointments || []).filter(appointment => {
    const term = searchTerm.toLowerCase();
    const client = (appointment.client || appointment.clientName || '').toLowerCase();
    const pet = (appointment.pet || appointment.petName || '').toLowerCase();
    const id = (appointment.id || '').toLowerCase();
    const doc = (appointment.clientDocument || '').toLowerCase();

    const matchesSearch = client.includes(term) ||
                         pet.includes(term) ||
                         id.includes(term) ||
                         doc.includes(term);
    const matchesStatus = statusFilter === 'all' || appointment.status === statusFilter;
    const matchesBookingSource = matchesBookingSourceFilter(appointment.bookingSource, bookingSourceFilter);
    
    // Filtro por vehículo
    const matchesVehicle = vehicleFilter === 'all' || 
      appointment.vehicle?.id === vehicleFilter || 
      appointment.vehicle?.id?.toString() === vehicleFilter;
    
    // Filtro por groomer
    const matchesGroomer = groomerFilter === 'all' || 
      appointment.groomerId?.toString() === groomerFilter ||
      appointment.groomer?.toLowerCase().includes(groomerFilter.toLowerCase());

    const aptPetId = String(appointment.petId || appointment.pet?.id || '');
    const matchesPet = petFilter === 'all' || aptPetId === petFilter;
    
    let matchesDate = true;
    const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = tomorrowDate.toLocaleDateString('en-CA');
    const aptDate = getAppointmentDateOnly(appointment.date);

    if (dateFilter === 'today') {
      matchesDate = aptDate === today;
    } else if (dateFilter === 'tomorrow') {
      matchesDate = aptDate === tomorrow;
    } else if (dateFilter === 'week') {
      const aptDay = new Date(`${aptDate}T12:00:00`);
      const now = new Date();
      const weekStart = new Date(now);
      const day = weekStart.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      weekStart.setDate(weekStart.getDate() + diffToMonday);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);
      matchesDate = aptDay >= weekStart && aptDay <= weekEnd;
    }
    
    return matchesSearch && matchesStatus && matchesDate && matchesVehicle && matchesGroomer && matchesPet && matchesBookingSource;
  });

  // Calcular estadísticas (normalizar date por si viene en ISO)
  const todayStr = new Date().toLocaleDateString('en-CA');
  const todayAppointments = (appointments || []).filter(apt => getAppointmentDateOnly(apt.date) === todayStr);
  const completedToday = todayAppointments.filter(apt => apt.status === 'completed').length;
  const inProgressToday = todayAppointments.filter(apt => apt.status === 'in-progress').length;
  const pendingToday = todayAppointments.filter(apt => apt.status === 'pending' || apt.status === 'confirmed').length;
  const recurringCount = (appointments || []).filter(apt => apt.recurring).length;

  const historyAppointments = (appointments || [])
    .filter((a) => ['completed', 'cancelled'].includes(String(a.status)))
    .slice(0, 40);

  return (
    <PageContainer className="animate-fade-in">
      <PageHeader
        showTitle={false}
        description="Filtros, recurrencias y seguimiento operativo de citas"
        actions={
          <>
            <Button variant="outline" onClick={() => setShowHistory(true)}>
              <History className="h-4 w-4 mr-2" />
              Historial
            </Button>
            <Button className="vf-gradient-btn" onClick={() => setShowNewAppointment(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nueva Cita
            </Button>
          </>
        }
      />

      <NewAppointmentDialog
        open={showNewAppointment}
        onOpenChange={(open) => {
          setShowNewAppointment(open);
          if (!open) {
            setNewAppointmentInitialPet(null);
            setNewAppointmentInitialClient(null);
          }
        }}
        onSuccess={() => fetchAppointments()}
        initialPetForNewAppointment={newAppointmentInitialPet}
        initialClientForNewAppointment={newAppointmentInitialClient}
      />

      <RescheduleDialog
        open={showRescheduleDialog}
        onOpenChange={(open) => {
          setShowRescheduleDialog(open);
          if (!open) setAppointmentToReschedule(null);
        }}
        appointment={appointmentToReschedule}
        onSuccess={() => {
          fetchAppointments();
          setShowRescheduleDialog(false);
          setAppointmentToReschedule(null);
        }}
      />

      <RecurringSeriesDialog
        open={showRecurringSeriesDialog}
        onOpenChange={setShowRecurringSeriesDialog}
        seriesId={selectedSeriesId}
        appointments={appointments || []}
        onEditSeries={handleEditRecurringSeries}
      />
      {selectedSeriesId && (
        <EditRecurringSeriesDialog
          open={showEditRecurringSeriesDialog}
          onOpenChange={setShowEditRecurringSeriesDialog}
          seriesId={selectedSeriesId}
          appointments={appointments || []}
          onSuccess={() => fetchAppointments()}
        />
      )}

      {/* Stats Cards */}
      <AppointmentStats appointments={appointments || []} />

      {/* Filters */}
      <AppointmentFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        vehicleFilter={vehicleFilter}
        onVehicleFilterChange={setVehicleFilter}
        bookingSourceFilter={bookingSourceFilter}
        onBookingSourceFilterChange={setBookingSourceFilter}
        vehicles={vehiclesDatabase}
        onClearFilters={() => {
          setStatusFilter('all');
          setDateFilter('week');
          setVehicleFilter('all');
          setBookingSourceFilter('all');
          setGroomerFilter('all');
          setPetFilter('all');
          setSearchTerm('');
        }}
      />

      {petFilter !== 'all' && (
        <div className="flex items-center justify-between rounded-lg border border-info/30 bg-info/10 px-3 py-2 text-sm text-foreground">
          <span>Filtro activo por mascota desde Gestión de Mascotas</span>
          <Button variant="ghost" size="sm" onClick={() => setPetFilter('all')}>Quitar filtro</Button>
        </div>
      )}

      <div className="space-y-4">
        {loadingAppointments ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="p-6 border border-border animate-pulse vf-card-surface">
                <div className="h-24 bg-muted rounded-lg" />
              </Card>
            ))}
          </div>
        ) : (
          filteredAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment.id}
              appointment={appointment}
              onComplete={handleMarkAsCompleted}
              onCancel={handleCancelAppointment}
              onClone={handleCloneAppointment}
              onReschedule={handleReschedule}
              onGenerateInvoice={handleGenerateInvoice}
              onCorrectDocument={handleCorrectDocument}
              onCollectPayment={handleCollectPayment}
              onViewRecurringSeries={handleViewRecurringSeries}
              onConfirm={async (id) => {
                try {
                  await confirmAppointment(id);
                  toast.success('Cita confirmada', {
                    description: 'La cita ha sido confirmada correctamente'
                  });
                } catch {
                  toast.error('Error al confirmar la cita', {
                    description: 'No se pudo confirmar la cita. Por favor, intenta nuevamente.'
                  });
                }
              }}
              onSendReminder={handleSendReminder}
              sendingReminder={sendingReminder}
              completingAppointment={completingAppointment}
              cancellingAppointment={cancellingAppointment}
              cloningAppointment={cloningAppointment}
              getStatusColor={getStatusColor}
              getStatusText={getStatusText}
            />
          ))
        )}
      </div>

      {!loadingAppointments && filteredAppointments.length === 0 && (
        <Card className="p-8 text-center">
          <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg mb-2">No se encontraron citas</h3>
          <p className="text-muted-foreground">
            {searchTerm || statusFilter !== 'all' 
              ? 'Intenta ajustar los filtros de búsqueda'
              : 'Programa tu primera cita para comenzar'
            }
          </p>
        </Card>
      )}

      {appointmentToInvoice && (
        <IssueDocumentDialog
          open={issueDocOpen}
          onOpenChange={setIssueDocOpen}
          appointmentId={appointmentToInvoice.id}
          appointmentLabel={`${appointmentToInvoice.clientName || appointmentToInvoice.client} — ${appointmentToInvoice.petName || appointmentToInvoice.pet}`}
          onSuccess={() => fetchAppointments()}
        />
      )}

      {appointmentToCorrect && (
        <DocumentCorrectionDialog
          open={correctDocOpen}
          onOpenChange={(open) => {
            setCorrectDocOpen(open);
            if (!open) setAppointmentToCorrect(null);
          }}
          appointmentId={appointmentToCorrect.id}
          appointmentLabel={`${appointmentToCorrect.clientName || appointmentToCorrect.client} — ${appointmentToCorrect.petName || appointmentToCorrect.pet}`}
          onSuccess={() => fetchAppointments()}
        />
      )}

      <Dialog open={showCloneDialog} onOpenChange={setShowCloneDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clonar Cita</DialogTitle>
            <DialogDescription>
              ¿Desea crear una copia exacta de esta cita?
            </DialogDescription>
          </DialogHeader>
          {appointmentToClone && (
            <div className="space-y-4">
              <Card className="p-4 bg-muted/50">
                <p className="font-semibold">{appointmentToClone.client} - {appointmentToClone.pet}</p>
                <p className="text-sm text-muted-foreground">{appointmentToClone.date} • {appointmentToClone.time}</p>
                <p className="text-sm text-muted-foreground">Total: S/ {appointmentToClone.totalPrice.toFixed(2)}</p>
              </Card>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowCloneDialog(false)}>
                  Cancelar
                </Button>
                <Button onClick={executeClone}>
                  <Copy className="h-4 w-4 mr-2" />
                  Clonar Cita
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showHistory} onOpenChange={setShowHistory}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Historial de citas</DialogTitle>
            <DialogDescription>Completadas y canceladas recientes</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto space-y-2 pr-1">
            {historyAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">No hay citas históricas para mostrar</p>
            ) : (
              historyAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{apt.clientName || apt.client} — {apt.petName || apt.pet}</p>
                    <p className="text-xs text-muted-foreground">
                      {getAppointmentDateOnly(apt.date)} · {apt.time || '—'}
                    </p>
                  </div>
                  <Badge className={getStatusColor(String(apt.status))}>{getStatusText(String(apt.status))}</Badge>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
