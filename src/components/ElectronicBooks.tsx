import { useState, useEffect, useCallback } from 'react';
import { Book, Download, FileText, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { sunatService } from '../services/sunatService';
import { usePurchases } from '../hooks/usePurchases';
import { apiClient } from '../utils/api/client';

function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ElectronicBooks() {
  const [selectedPeriod, setSelectedPeriod] = useState(new Date().toISOString().substring(0, 7)); // YYYY-MM
  const [selectedBook, setSelectedBook] = useState<'ventas' | 'compras' | 'diario' | 'mayor'>('ventas');
  const [records, setRecords] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { purchases, reload: refreshPurchases } = usePurchases();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [allRecords, entriesRes] = await Promise.all([
        sunatService.getAllRecords(),
        apiClient.get<{ data?: any[] }>('/accounting-entries', { per_page: '100' }).catch(() => ({ data: [] })),
      ]);
      setRecords(Array.isArray(allRecords) ? allRecords : []);
      const list = Array.isArray((entriesRes as any)?.data) ? (entriesRes as any).data : [];
      setEntries(list);
      refreshPurchases?.();
    } catch {
      toast.error('Error al cargar datos de libros electrónicos');
    } finally {
      setLoading(false);
    }
  }, [refreshPurchases]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const [year, month] = selectedPeriod.split('-');

  const registros = records.filter((record) => {
    if (!record.fecha_emision) return false;
    const raw = String(record.fecha_emision).substring(0, 7);
    return raw === selectedPeriod;
  });

  const ventas = registros.filter((r) => r.tipo_documento === '01' || r.tipo_documento === '03');

  const comprasPeriodo = purchases.filter((p: any) => {
    const d = String(p.order_date || p.date || '').substring(0, 7);
    return d === selectedPeriod && p.status !== 'cancelled';
  });

  const diarioPeriodo = entries.filter((e) => String(e.date || '').substring(0, 7) === selectedPeriod);

  const handleExportVentasCsv = () => {
    if (ventas.length === 0) {
      toast.warning('No hay registros de ventas en el período seleccionado');
      return;
    }
    const headers = ['Fecha', 'Tipo', 'Numero', 'Documento_Cliente', 'Razon_Social', 'Base_Imponible', 'IGV', 'Total', 'Estado_SUNAT'];
    const rows = ventas.map((v) => [
      v.fecha_emision || '',
      v.tipo_documento === '01' ? 'FACTURA' : 'BOLETA',
      v.numero_completo || '',
      v.client?.numero_documento || '',
      `"${String(v.client?.razon_social || 'CLIENTE').replace(/"/g, '""')}"`,
      (parseFloat(v.mto_oper_gravadas) || 0).toFixed(2),
      (parseFloat(v.mto_igv) || 0).toFixed(2),
      (parseFloat(v.mto_imp_venta) || 0).toFixed(2),
      v.estado_sunat || '',
    ].join(','));
    downloadTextFile(`registro-ventas-${selectedPeriod}.csv`, '\uFEFF' + [headers.join(','), ...rows].join('\n'));
    toast.success(`Registro de Ventas (${ventas.length} filas) exportado a CSV/Excel`);
  };

  const handleExportVentasPle = () => {
    if (ventas.length === 0) {
      toast.warning('No hay registros de ventas para generar archivo PLE');
      return;
    }
    const periodoPle = `${year}${month}00`;
    const lines = ventas.map((v, idx) => {
      const [serie = '', corr = ''] = String(v.numero_completo || '').split('-');
      const base = (parseFloat(v.mto_oper_gravadas) || 0).toFixed(2);
      const igv = (parseFloat(v.mto_igv) || 0).toFixed(2);
      const total = (parseFloat(v.mto_imp_venta) || 0).toFixed(2);
      const fecha = v.fecha_emision ? String(v.fecha_emision).split('-').reverse().join('/') : '';
      return [
        periodoPle,
        `M${String(idx + 1).padStart(6, '0')}`,
        `M${idx + 1}`,
        fecha,
        '',
        v.tipo_documento || '03',
        serie,
        corr,
        '',
        v.client?.tipo_documento || '1',
        v.client?.numero_documento || '00000000',
        v.client?.razon_social || 'CLIENTE',
        '0.00',
        base,
        '0.00',
        igv,
        '0.00',
        '0.00',
        '0.00',
        '0.00',
        '0.00',
        '0.00',
        '0.00',
        '0.00',
        total,
        'PEN',
        '1.000',
        '', '', '', '', '', '', '', '1', '',
      ].join('|');
    });
    downloadTextFile(`LE_${periodoPle}_140100_00_1_1_1_1.txt`, lines.join('\n'), 'text/plain;charset=utf-8;');
    toast.success(`Archivo PLE 14.1 (${ventas.length} comprobantes) descargado`);
  };

  const handleExportComprasCsv = () => {
    if (comprasPeriodo.length === 0) {
      toast.warning('No hay compras en el período seleccionado');
      return;
    }
    const headers = ['Fecha', 'Orden', 'Proveedor', 'Estado', 'Base_Imponible', 'IGV', 'Total'];
    const rows = comprasPeriodo.map((c: any) => {
      const total = Number(c.total || 0);
      const base = total / 1.18;
      const igv = total - base;
      return [
        c.order_date || c.date || '',
        c.order_number || c.id || '',
        `"${String(c.supplier?.name || c.supplier_name || 'PROVEEDOR').replace(/"/g, '""')}"`,
        c.status || '',
        base.toFixed(2),
        igv.toFixed(2),
        total.toFixed(2),
      ].join(',');
    });
    downloadTextFile(`registro-compras-${selectedPeriod}.csv`, '\uFEFF' + [headers.join(','), ...rows].join('\n'));
    toast.success(`Registro de Compras (${comprasPeriodo.length} filas) exportado`);
  };

  const renderRegistroVentas = () => {
    const totalBase = ventas.reduce((acc, v) => acc + (parseFloat(v.mto_oper_gravadas) || 0), 0);
    const totalIgv = ventas.reduce((acc, v) => acc + (parseFloat(v.mto_igv) || 0), 0);
    const totalTotal = ventas.reduce((acc, v) => acc + (parseFloat(v.mto_imp_venta) || 0), 0);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Registro de Ventas e Ingresos (Formato 14.1)</h3>
            <p className="text-sm text-muted-foreground">Período: {selectedPeriod}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportVentasCsv}>
              <Download className="w-4 h-4 mr-2" />Excel / CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportVentasPle}>
              <FileText className="w-4 h-4 mr-2" />PLE TXT
            </Button>
          </div>
        </div>

        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs">Fecha</TableHead>
                <TableHead className="text-xs">Tipo</TableHead>
                <TableHead className="text-xs">Número</TableHead>
                <TableHead className="text-xs">Razón Social</TableHead>
                <TableHead className="text-xs text-right">Base Imp.</TableHead>
                <TableHead className="text-xs text-right">IGV</TableHead>
                <TableHead className="text-xs text-right">Total</TableHead>
                <TableHead className="text-xs">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ventas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    {loading ? 'Cargando...' : 'No hay registros de ventas en este período'}
                  </TableCell>
                </TableRow>
              ) : (
                ventas.map((venta, index) => (
                  <TableRow key={venta.id ?? index}>
                    <TableCell className="text-xs whitespace-nowrap">{venta.fecha_emision}</TableCell>
                    <TableCell className="text-xs">{venta.tipo_documento === '01' ? 'FACT' : 'BOL'}</TableCell>
                    <TableCell className="text-xs font-mono">{venta.numero_completo}</TableCell>
                    <TableCell className="text-xs">{venta.client?.razon_social || 'N/A'}</TableCell>
                    <TableCell className="text-xs text-right">S/ {(parseFloat(venta.mto_oper_gravadas) || 0).toFixed(2)}</TableCell>
                    <TableCell className="text-xs text-right">S/ {(parseFloat(venta.mto_igv) || 0).toFixed(2)}</TableCell>
                    <TableCell className="text-xs text-right font-semibold">S/ {(parseFloat(venta.mto_imp_venta) || 0).toFixed(2)}</TableCell>
                    <TableCell className="text-xs">
                      <Badge variant="outline">{venta.estado_sunat || 'EMITIDO'}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {ventas.length > 0 && (
          <Card className="p-4 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div><p className="text-xs text-muted-foreground">Total Base</p><p className="text-lg font-bold">S/ {totalBase.toFixed(2)}</p></div>
              <div><p className="text-xs text-muted-foreground">Total IGV</p><p className="text-lg font-bold">S/ {totalIgv.toFixed(2)}</p></div>
              <div><p className="text-xs text-muted-foreground">Total General</p><p className="text-lg font-bold text-blue-600 dark:text-blue-400">S/ {totalTotal.toFixed(2)}</p></div>
            </div>
          </Card>
        )}
      </div>
    );
  };

  const renderRegistroCompras = () => {
    const totalCompras = comprasPeriodo.reduce((acc: number, c: any) => acc + (Number(c.total) || 0), 0);
    const totalBase = totalCompras / 1.18;
    const totalIgv = totalCompras - totalBase;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Registro de Compras (Formato 8.1)</h3>
            <p className="text-sm text-muted-foreground">Órdenes de compra reales del período {selectedPeriod}</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleExportComprasCsv}>
            <Download className="w-4 h-4 mr-2" />Exportar CSV
          </Button>
        </div>

        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs">Fecha</TableHead>
                <TableHead className="text-xs">N° Orden</TableHead>
                <TableHead className="text-xs">Proveedor</TableHead>
                <TableHead className="text-xs text-right">Base Imp.</TableHead>
                <TableHead className="text-xs text-right">IGV</TableHead>
                <TableHead className="text-xs text-right">Total</TableHead>
                <TableHead className="text-xs">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {comprasPeriodo.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No hay compras registradas en este período
                  </TableCell>
                </TableRow>
              ) : (
                comprasPeriodo.map((c: any) => {
                  const total = Number(c.total || 0);
                  const base = total / 1.18;
                  const igv = total - base;
                  return (
                    <TableRow key={c.id}>
                      <TableCell className="text-xs">{c.order_date || c.date || '—'}</TableCell>
                      <TableCell className="text-xs font-mono">{c.order_number || `OC-${c.id}`}</TableCell>
                      <TableCell className="text-xs">{c.supplier?.name || c.supplier_name || 'Proveedor'}</TableCell>
                      <TableCell className="text-xs text-right">S/ {base.toFixed(2)}</TableCell>
                      <TableCell className="text-xs text-right">S/ {igv.toFixed(2)}</TableCell>
                      <TableCell className="text-xs text-right font-semibold">S/ {total.toFixed(2)}</TableCell>
                      <TableCell className="text-xs"><Badge variant="secondary">{c.status}</Badge></TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {comprasPeriodo.length > 0 && (
          <Card className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div><p className="text-xs text-muted-foreground">Base Compras</p><p className="text-lg font-bold">S/ {totalBase.toFixed(2)}</p></div>
              <div><p className="text-xs text-muted-foreground">Crédito Fiscal IGV</p><p className="text-lg font-bold">S/ {totalIgv.toFixed(2)}</p></div>
              <div><p className="text-xs text-muted-foreground">Total Compras</p><p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">S/ {totalCompras.toFixed(2)}</p></div>
            </div>
          </Card>
        )}
      </div>
    );
  };

  const renderLibroDiario = () => (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold">Libro Diario (Asientos Contables)</h3>
        <p className="text-sm text-muted-foreground">Asientos registrados en base de datos para {selectedPeriod}</p>
      </div>
      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="text-xs">Fecha</TableHead>
              <TableHead className="text-xs">Número</TableHead>
              <TableHead className="text-xs">Glosa / Descripción</TableHead>
              <TableHead className="text-xs">Líneas</TableHead>
              <TableHead className="text-xs text-right">Total Debe</TableHead>
              <TableHead className="text-xs text-right">Total Haber</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {diarioPeriodo.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No hay asientos contables registrados en {selectedPeriod}. Puedes crearlos desde Contabilidad.
                </TableCell>
              </TableRow>
            ) : (
              diarioPeriodo.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-xs whitespace-nowrap">{entry.date}</TableCell>
                  <TableCell className="text-xs font-mono">{entry.number}</TableCell>
                  <TableCell className="text-xs">{entry.description || '—'}</TableCell>
                  <TableCell className="text-xs">{Array.isArray(entry.lines) ? entry.lines.length : 0}</TableCell>
                  <TableCell className="text-xs text-right">S/ {Number(entry.total_debit || 0).toFixed(2)}</TableCell>
                  <TableCell className="text-xs text-right font-semibold">S/ {Number(entry.total_credit || 0).toFixed(2)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );

  const renderLibroMayor = () => {
    const accountSummary = new Map<string, { code: string; name: string; debit: number; credit: number }>();
    for (const entry of diarioPeriodo) {
      for (const line of entry.lines || []) {
        const key = String(line.account_code || '');
        const existing = accountSummary.get(key) || {
          code: key,
          name: line.account_name || key,
          debit: 0,
          credit: 0,
        };
        existing.debit += Number(line.debit || 0);
        existing.credit += Number(line.credit || 0);
        accountSummary.set(key, existing);
      }
    }
    const rows = Array.from(accountSummary.values()).sort((a, b) => a.code.localeCompare(b.code));

    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold">Libro Mayor (Resumen por Cuenta)</h3>
          <p className="text-sm text-muted-foreground">Consolidado automático de cuentas desde el Libro Diario de {selectedPeriod}</p>
        </div>
        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs">Cuenta</TableHead>
                <TableHead className="text-xs">Descripción</TableHead>
                <TableHead className="text-xs text-right">Total Debe</TableHead>
                <TableHead className="text-xs text-right">Total Haber</TableHead>
                <TableHead className="text-xs text-right">Saldo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Sin movimientos contables en {selectedPeriod}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow key={r.code}>
                    <TableCell className="text-xs font-mono font-semibold">{r.code}</TableCell>
                    <TableCell className="text-xs">{r.name}</TableCell>
                    <TableCell className="text-xs text-right">S/ {r.debit.toFixed(2)}</TableCell>
                    <TableCell className="text-xs text-right">S/ {r.credit.toFixed(2)}</TableCell>
                    <TableCell className="text-xs text-right font-semibold">S/ {(r.debit - r.credit).toFixed(2)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Libros Electrónicos</h2>
          <p className="text-sm text-muted-foreground">Registros contables según normativa SUNAT</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Button variant="outline" onClick={() => void fetchData()} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <div className="space-y-1">
            <Label className="text-xs">Período</Label>
            <Input type="month" value={selectedPeriod} onChange={(e) => setSelectedPeriod(e.target.value)} className="w-[180px]" />
          </div>
        </div>
      </div>

      <Tabs value={selectedBook} onValueChange={(v: any) => setSelectedBook(v)}>
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto">
          <TabsTrigger value="ventas"><TrendingUp className="w-4 h-4 mr-2" />Ventas</TabsTrigger>
          <TabsTrigger value="compras"><TrendingDown className="w-4 h-4 mr-2" />Compras</TabsTrigger>
          <TabsTrigger value="diario"><FileText className="w-4 h-4 mr-2" />Diario</TabsTrigger>
          <TabsTrigger value="mayor"><Book className="w-4 h-4 mr-2" />Mayor</TabsTrigger>
        </TabsList>
        <TabsContent value="ventas" className="mt-6">{renderRegistroVentas()}</TabsContent>
        <TabsContent value="compras" className="mt-6">{renderRegistroCompras()}</TabsContent>
        <TabsContent value="diario" className="mt-6">{renderLibroDiario()}</TabsContent>
        <TabsContent value="mayor" className="mt-6">{renderLibroMayor()}</TabsContent>
      </Tabs>
    </div>
  );
}
