import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Car,
  Users,
  Calendar,
  BarChart3,
  RefreshCw,
  FileText,
  Wallet,
} from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import { useInvoices } from '../hooks/useInvoices';
import { useVehicles } from '../hooks/useVehicles';
import { useClients } from '../hooks/useClients';
import { useAppointments } from '../hooks/useAppointments';
import { usePurchases } from '../hooks/usePurchases';
import { apiClient } from '../utils/api/client';
import { subscribeDataChanged } from '../services/eventBus';

export function FinancialManagement() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().substring(0, 7));
  const [movements, setMovements] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loadingCash, setLoadingCash] = useState(false);

  const { invoices, loading: loadingInvoices, refreshInvoices } = useInvoices();
  const { vehicles, loading: loadingVehicles, refetch: refetchVehicles } = useVehicles();
  const { clients } = useClients();
  const { appointments, refreshAppointments } = useAppointments();
  const { purchases, reload: refreshPurchases } = usePurchases();

  const loadCashData = useCallback(async () => {
    setLoadingCash(true);
    try {
      const [movRes, sesRes] = await Promise.all([
        apiClient.get<any>('/cash-movements', { per_page: '200' }).catch(() => ({ data: [] })),
        apiClient.get<any>('/cash-sessions', { per_page: '50' }).catch(() => ({ data: [] })),
      ]);
      const movList = Array.isArray(movRes?.data?.data)
        ? movRes.data.data
        : Array.isArray(movRes?.data)
        ? movRes.data
        : [];
      const sesList = Array.isArray(sesRes?.data?.data)
        ? sesRes.data.data
        : Array.isArray(sesRes?.data)
        ? sesRes.data
        : [];
      setMovements(movList);
      setSessions(sesList);
    } finally {
      setLoadingCash(false);
    }
  }, []);

  useEffect(() => {
    void loadCashData();
    return subscribeDataChanged(['cash', 'payments', 'invoices', 'appointments', 'purchases'], () => {
      void loadCashData();
      refreshInvoices?.();
      refreshAppointments?.();
      refreshPurchases?.();
    });
  }, [loadCashData, refreshInvoices, refreshAppointments, refreshPurchases]);

  const loading = loadingInvoices || loadingVehicles || loadingCash;

  const handleRefresh = () => {
    refreshInvoices?.();
    refetchVehicles?.();
    refreshAppointments?.();
    refreshPurchases?.();
    void loadCashData();
  };

  // Filtrar registros reales por el mes seleccionado (YYYY-MM)
  const metrics = useMemo(() => {
    const monthInvoices = (invoices || []).filter((inv: any) => {
      const dateStr = String(inv.fecha_emision || inv.issueDate || inv.created_at || '').substring(0, 7);
      return dateStr === selectedMonth && inv.estado_sunat !== 'ANULADO' && inv.status !== 'cancelled';
    });

    const monthAppointments = (appointments || []).filter((apt: any) => {
      const dateStr = String(apt.date || '').substring(0, 7);
      return dateStr === selectedMonth && apt.status !== 'Cancelada';
    });

    const completedAppointments = monthAppointments.filter((a: any) => a.status === 'Completada');

    const monthPurchases = (purchases || []).filter((p: any) => {
      const dateStr = String(p.order_date || p.date || '').substring(0, 7);
      return dateStr === selectedMonth && p.status !== 'cancelled';
    });

    const monthMovements = (movements || []).filter((m: any) => {
      const dateStr = String(m.movement_date || m.created_at || m.timestamp || '').substring(0, 7);
      return dateStr === selectedMonth;
    });

    const invoicedRevenue = monthInvoices.reduce(
      (sum: number, inv: any) => sum + Number(inv.mto_imp_venta ?? inv.total ?? 0),
      0
    );

    const appointmentsRevenue = completedAppointments.reduce(
      (sum: number, apt: any) => sum + Number(apt.total ?? apt.price ?? 0),
      0
    );

    const cashIncome = monthMovements
      .filter((m: any) => String(m.type || '').toUpperCase() === 'INCOME')
      .reduce((sum: number, m: any) => sum + Number(m.amount || 0), 0);

    const cashExpenses = monthMovements
      .filter((m: any) => String(m.type || '').toUpperCase() === 'EXPENSE')
      .reduce((sum: number, m: any) => sum + Number(m.amount || 0), 0);

    const purchasesCost = monthPurchases.reduce((sum: number, p: any) => sum + Number(p.total || 0), 0);

    const totalRevenue = Math.max(invoicedRevenue, cashIncome, appointmentsRevenue);
    const totalExpenses = cashExpenses + purchasesCost;
    const netResult = totalRevenue - totalExpenses;
    const operatingMargin = totalRevenue > 0 ? (netResult / totalRevenue) * 100 : 0;

    // Desglose por unidad vehicular real desde BD
    const byVehicle = (vehicles || []).map((v: any) => {
      const vId = String(v.id);
      const vApts = monthAppointments.filter((a: any) => String(a.vehicle_id ?? a.vehicleId ?? '') === vId);
      const vCompleted = vApts.filter((a: any) => a.status === 'Completada');
      const vRevenue = vCompleted.reduce((s: number, a: any) => s + Number(a.total ?? a.price ?? 0), 0);
      const vCashIn = monthMovements
        .filter((m: any) => String(m.vehicle_id ?? '') === vId && String(m.type || '').toUpperCase() === 'INCOME')
        .reduce((s: number, m: any) => s + Number(m.amount || 0), 0);
      const vCashOut = monthMovements
        .filter((m: any) => String(m.vehicle_id ?? '') === vId && String(m.type || '').toUpperCase() === 'EXPENSE')
        .reduce((s: number, m: any) => s + Number(m.amount || 0), 0);
      const effectiveIncome = Math.max(vRevenue, vCashIn);
      const margin = effectiveIncome > 0 ? ((effectiveIncome - vCashOut) / effectiveIncome) * 100 : 0;

      return {
        id: vId,
        name: v.name || v.modelo || `Unidad #${v.id}`,
        plate: v.placa || v.plate || 'Sin placa',
        appointmentsTotal: vApts.length,
        appointmentsCompleted: vCompleted.length,
        revenue: effectiveIncome,
        expenses: vCashOut,
        net: effectiveIncome - vCashOut,
        margin,
      };
    });

    const activeClientsCount = (clients || []).filter((c: any) => c.activo !== false && c.isActive !== false).length;

    return {
      invoicedRevenue,
      appointmentsRevenue,
      cashIncome,
      cashExpenses,
      purchasesCost,
      totalRevenue,
      totalExpenses,
      netResult,
      operatingMargin,
      invoicesCount: monthInvoices.length,
      appointmentsCount: monthAppointments.length,
      completedAppointmentsCount: completedAppointments.length,
      purchasesCount: monthPurchases.length,
      sessionsCount: (sessions || []).length,
      totalClients: (clients || []).length,
      activeClientsCount,
      byVehicle,
    };
  }, [invoices, appointments, purchases, movements, vehicles, clients, sessions, selectedMonth]);

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-primary" />
            Gestión Financiera
          </h1>
          <p className="text-sm text-muted-foreground">
            Consolidado real conectado a Facturación, Caja, Compras, Citas y Flota del período {selectedMonth}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          />
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>
      </div>

      {/* KPIs Financieros Reales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Ingresos del Período</span>
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-bold">S/ {metrics.totalRevenue.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground">
            Facturado: S/ {metrics.invoicedRevenue.toFixed(2)} ({metrics.invoicesCount} CPE)
          </p>
        </Card>

        <Card className="p-5 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Egresos y Compras</span>
            <TrendingDown className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="text-2xl font-bold">S/ {metrics.totalExpenses.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground">
            Caja: S/ {metrics.cashExpenses.toFixed(2)} · Compras: S/ {metrics.purchasesCost.toFixed(2)}
          </p>
        </Card>

        <Card className="p-5 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Resultado Neto Estimado</span>
            <DollarSign className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className={`text-2xl font-bold ${metrics.netResult >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            S/ {metrics.netResult.toFixed(2)}
          </p>
          <p className="text-xs text-muted-foreground">
            Margen operativo: {metrics.operatingMargin.toFixed(1)}%
          </p>
        </Card>

        <Card className="p-5 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Operación y Cartera</span>
            <Users className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          </div>
          <p className="text-2xl font-bold">{metrics.completedAppointmentsCount} / {metrics.appointmentsCount}</p>
          <p className="text-xs text-muted-foreground">
            Citas completadas · {metrics.activeClientsCount} clientes activos
          </p>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3 h-auto">
          <TabsTrigger value="overview">Estado de Resultados</TabsTrigger>
          <TabsTrigger value="vehicles">Rentabilidad por Unidad ({metrics.byVehicle.length})</TabsTrigger>
          <TabsTrigger value="cashflow">Flujo de Caja y Compras</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Resumen de Resultados — {selectedMonth}
            </h2>
            <div className="divide-y text-sm">
              <div className="py-3 flex justify-between">
                <span>Ingresos Facturados (Comprobantes SUNAT)</span>
                <span className="font-semibold">S/ {metrics.invoicedRevenue.toFixed(2)}</span>
              </div>
              <div className="py-3 flex justify-between">
                <span>Ingresos Registrados en Caja</span>
                <span className="font-semibold">S/ {metrics.cashIncome.toFixed(2)}</span>
              </div>
              <div className="py-3 flex justify-between">
                <span>Ingresos de Citas Completadas</span>
                <span className="font-semibold">S/ {metrics.appointmentsRevenue.toFixed(2)}</span>
              </div>
              <div className="py-3 flex justify-between text-rose-600 dark:text-rose-400">
                <span>(-) Órdenes de Compra ({metrics.purchasesCount})</span>
                <span className="font-semibold">- S/ {metrics.purchasesCost.toFixed(2)}</span>
              </div>
              <div className="py-3 flex justify-between text-rose-600 dark:text-rose-400">
                <span>(-) Egresos Operativos de Caja</span>
                <span className="font-semibold">- S/ {metrics.cashExpenses.toFixed(2)}</span>
              </div>
              <div className="py-3 flex justify-between text-base font-bold">
                <span>Resultado Neto del Período</span>
                <span className={metrics.netResult >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                  S/ {metrics.netResult.toFixed(2)}
                </span>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="vehicles" className="mt-4">
          {metrics.byVehicle.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">
              <Car className="h-10 w-10 mx-auto mb-2 opacity-50" />
              No hay vehículos registrados en la empresa para calcular rentabilidad por unidad.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {metrics.byVehicle.map((v) => (
                <Card key={v.id} className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold flex items-center gap-2">
                        <Car className="h-4 w-4 text-primary" />
                        {v.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">Placa: {v.plate}</p>
                    </div>
                    <Badge variant={v.net >= 0 ? 'default' : 'destructive'}>
                      Margen {v.margin.toFixed(1)}%
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm pt-1">
                    <div>
                      <p className="text-xs text-muted-foreground">Ingresos</p>
                      <p className="font-semibold">S/ {v.revenue.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Egresos</p>
                      <p className="font-semibold">S/ {v.expenses.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Neto</p>
                      <p className="font-bold">S/ {v.net.toFixed(2)}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Citas completadas</span>
                      <span>{v.appointmentsCompleted} / {v.appointmentsTotal}</span>
                    </div>
                    <Progress value={v.appointmentsTotal > 0 ? (v.appointmentsCompleted / v.appointmentsTotal) * 100 : 0} />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="cashflow" className="mt-4">
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              Flujo de Efectivo y Sesiones de Caja
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-lg border">
                <p className="text-xs text-muted-foreground">Entradas de Caja ({selectedMonth})</p>
                <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">S/ {metrics.cashIncome.toFixed(2)}</p>
              </div>
              <div className="p-4 rounded-lg border">
                <p className="text-xs text-muted-foreground">Salidas de Caja ({selectedMonth})</p>
                <p className="text-xl font-bold text-rose-600 dark:text-rose-400">S/ {metrics.cashExpenses.toFixed(2)}</p>
              </div>
              <div className="p-4 rounded-lg border">
                <p className="text-xs text-muted-foreground">Flujo Neto de Caja</p>
                <p className="text-xl font-bold">S/ {(metrics.cashIncome - metrics.cashExpenses).toFixed(2)}</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Sesiones históricas registradas en el sistema: {metrics.sessionsCount}. Todos los montos se calculan en tiempo real desde la base de datos.
            </p>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
