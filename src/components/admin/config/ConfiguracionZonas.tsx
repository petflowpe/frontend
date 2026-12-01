import { useState, useEffect, useCallback } from 'react';
import { MapPin, Plus, Trash2, RefreshCw, Loader2, Palette } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Switch } from '../../ui/switch';
import { Badge } from '../../ui/badge';
import { toast } from 'sonner';
import { apiClient } from '../../../utils/api/client';
import { notifyDataChanged } from '../../../services/eventBus';

interface ZoneRecord {
  id: number;
  company_id: number;
  name: string;
  color: string | null;
  districts: string[] | null;
  coverage: string | null;
  demand: number | null;
  active: boolean;
}

const COLOR_PRESETS = ['#2563eb', '#059669', '#7c3aed', '#d97706', '#dc2626', '#0891b2'];

export default function ConfiguracionZonas() {
  const [zonas, setZonas] = useState<ZoneRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newZona, setNewZona] = useState({
    name: '',
    districtsText: '',
    coverage: 'Alta',
    color: '#2563eb',
  });

  const loadZones = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<{ success?: boolean; data?: ZoneRecord[] }>('/zones');
      const list = Array.isArray((res as any)?.data) ? (res as any).data : Array.isArray(res) ? res : [];
      setZonas(list);
    } catch (e: any) {
      toast.error(e?.message || 'No se pudieron cargar las zonas de cobertura');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadZones();
  }, [loadZones]);

  const handleAddZona = async () => {
    const name = newZona.name.trim();
    if (!name) {
      toast.error('Ingresa el nombre de la zona');
      return;
    }

    const districts = newZona.districtsText
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const res = await apiClient.post<{ success?: boolean; data?: ZoneRecord }>('/zones', {
        name,
        districts: districts.length > 0 ? districts : [name],
        coverage: newZona.coverage || 'Alta',
        color: newZona.color || '#2563eb',
        active: true,
      });
      const created = (res as any)?.data ?? res;
      if (created?.id) {
        setZonas((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      } else {
        await loadZones();
      }
      setNewZona({ name: '', districtsText: '', coverage: 'Alta', color: '#2563eb' });
      notifyDataChanged('routes', { action: 'zone-created' });
      toast.success(`Zona "${name}" guardada en base de datos`);
    } catch (e: any) {
      toast.error(e?.message || 'Error al guardar la zona');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleZona = async (zona: ZoneRecord) => {
    const nextActive = !zona.active;
    setZonas((prev) => prev.map((z) => (z.id === zona.id ? { ...z, active: nextActive } : z)));
    try {
      await apiClient.put(`/zones/${zona.id}`, { active: nextActive });
      notifyDataChanged('routes', { action: 'zone-updated', id: zona.id });
      toast.success(`Zona "${zona.name}" ${nextActive ? 'activada' : 'desactivada'}`);
    } catch (e: any) {
      setZonas((prev) => prev.map((z) => (z.id === zona.id ? { ...z, active: zona.active } : z)));
      toast.error(e?.message || 'No se pudo actualizar la zona');
    }
  };

  const handleDeleteZona = async (zona: ZoneRecord) => {
    if (!window.confirm(`¿Eliminar la zona "${zona.name}"?`)) return;
    try {
      await apiClient.delete(`/zones/${zona.id}`);
      setZonas((prev) => prev.filter((z) => z.id !== zona.id));
      notifyDataChanged('routes', { action: 'zone-deleted', id: zona.id });
      toast.success(`Zona "${zona.name}" eliminada`);
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo eliminar la zona');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <MapPin className="h-6 w-6 text-primary" />
            Zonas de Cobertura
          </h1>
          <p className="text-sm text-muted-foreground">
            Configuración persistente en base de datos para rutas, flota y cobertura por distrito.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadZones()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {/* Formulario para agregar zona */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="size-5" />
            Agregar Nueva Zona
          </CardTitle>
          <CardDescription>
            Define el nombre de la zona y los distritos que agrupa (separados por coma).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-3 space-y-1.5">
              <Label>Nombre de la Zona *</Label>
              <Input
                value={newZona.name}
                onChange={(e) => setNewZona({ ...newZona, name: e.target.value })}
                placeholder="Ej. Zona Lima Moderna"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <Label>Distritos (separados por coma)</Label>
              <Input
                value={newZona.districtsText}
                onChange={(e) => setNewZona({ ...newZona, districtsText: e.target.value })}
                placeholder="Miraflores, San Isidro, Barranco"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <Label>Cobertura</Label>
              <Input
                value={newZona.coverage}
                onChange={(e) => setNewZona({ ...newZona, coverage: e.target.value })}
                placeholder="Alta / Media"
              />
            </div>

            <div className="md:col-span-1 space-y-1.5">
              <Label className="flex items-center gap-1">
                <Palette className="h-3.5 w-3.5" /> Color
              </Label>
              <div className="flex items-center gap-1 h-9">
                {COLOR_PRESETS.slice(0, 4).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewZona({ ...newZona, color: c })}
                    className={`w-5 h-5 rounded-full border-2 transition-transform ${
                      newZona.color === c ? 'scale-110 border-foreground' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>

            <div className="md:col-span-2">
              <Button onClick={handleAddZona} disabled={saving} className="w-full">
                {saving ? <Loader2 className="size-4 mr-2 animate-spin" /> : <Plus className="size-4 mr-2" />}
                Guardar Zona
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de zonas */}
      {loading ? (
        <Card className="p-8 text-center text-muted-foreground">
          <Loader2 className="size-8 mx-auto mb-3 animate-spin" />
          Cargando zonas desde el servidor...
        </Card>
      ) : zonas.length === 0 ? (
        <Card className="p-8 text-center">
          <MapPin className="size-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="font-semibold">No hay zonas configuradas</h3>
          <p className="text-muted-foreground mt-1 text-sm">
            Crea tu primera zona de cobertura arriba para organizarla en el Planificador de Rutas.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {zonas.map((zona) => (
            <Card key={zona.id} className={!zona.active ? 'opacity-60' : ''}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: zona.color || '#2563eb' }}
                    />
                    <div className="min-w-0">
                      <h4 className="font-semibold truncate">{zona.name}</h4>
                      <p className="text-xs text-muted-foreground">
                        Cobertura: {zona.coverage || 'Estándar'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      checked={Boolean(zona.active)}
                      onCheckedChange={() => void handleToggleZona(zona)}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleDeleteZona(zona)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Array.isArray(zona.districts) && zona.districts.length > 0 ? (
                    zona.districts.map((dist, idx) => (
                      <Badge key={`${zona.id}-${idx}`} variant="secondary" className="text-xs">
                        {dist}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">Sin distritos asignados</span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
