import { useState, useEffect, useCallback, useRef } from 'react';
import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Save,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { toast } from 'sonner';
import { apiClient } from '../../utils/api/client';
import { API } from '../../utils/api/endpoints';

export interface ConsentTemplateItem {
  id: number;
  name: string;
  category: 'grooming' | 'medical' | 'anesthesia' | 'third_party' | 'behavior' | 'other';
  description: string | null;
  content: string;
  is_active: boolean;
  requires_procedure: boolean;
  usage_count?: number;
}

const CATEGORIES: { value: ConsentTemplateItem['category']; label: string }[] = [
  { value: 'grooming', label: 'Grooming / Estética' },
  { value: 'behavior', label: 'Manejo especial / Bozal' },
  { value: 'medical', label: 'Baño medicado / Clínico' },
  { value: 'anesthesia', label: 'Sedación / Anestesia' },
  { value: 'third_party', label: 'Autorización a terceros' },
  { value: 'other', label: 'Otro' },
];

const VARIABLES: { token: string; label: string; sample: string }[] = [
  { token: '{{cliente.nombre}}', label: 'Cliente', sample: 'María López García' },
  { token: '{{cliente.documento}}', label: 'Doc. Cliente', sample: '71234567' },
  { token: '{{cliente.telefono}}', label: 'Tel. Cliente', sample: '987 654 321' },
  { token: '{{mascota.nombre}}', label: 'Mascota', sample: 'Max' },
  { token: '{{mascota.especie}}', label: 'Especie', sample: 'Perro' },
  { token: '{{mascota.raza}}', label: 'Raza', sample: 'Shih Tzu' },
  { token: '{{empresa.nombre}}', label: 'Empresa', sample: 'SmartPet Mobile Grooming' },
  { token: '{{fecha}}', label: 'Fecha', sample: '28/11/2026' },
  { token: '{{hora}}', label: 'Hora', sample: '10:30' },
  { token: '{{procedimiento}}', label: 'Procedimiento', sample: 'Baño medicado dermatológico' },
  { token: '{{profesional}}', label: 'Profesional', sample: 'Carlos Groomer' },
];

function renderPreview(content: string): string {
  let out = content;
  for (const v of VARIABLES) {
    out = out.split(v.token).join(v.sample);
  }
  return out;
}

export function ConsentsSettings({ companyId }: { companyId?: number | null }) {
  const [templates, setTemplates] = useState<ConsentTemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ConsentTemplateItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ConsentTemplateItem['category']>('grooming');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [requiresProcedure, setRequiresProcedure] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {};
      if (companyId) params.company_id = companyId;
      const res = await apiClient.get<{ data?: ConsentTemplateItem[] }>(API.consents.templates, params);
      setTemplates(Array.isArray(res) ? res : res?.data ?? []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Error al cargar plantillas');
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory('grooming');
    setDescription('');
    setContent(
      'Yo, {{cliente.nombre}}, identificado(a) con documento {{cliente.documento}}, autorizo a {{empresa.nombre}} a realizar la atención de mi mascota {{mascota.nombre}} ({{mascota.especie}} - {{mascota.raza}}) el día {{fecha}}.'
    );
    setIsActive(true);
    setRequiresProcedure(false);
    setShowPreview(false);
    setModalOpen(true);
  };

  const openEdit = (tpl: ConsentTemplateItem) => {
    setEditing(tpl);
    setName(tpl.name);
    setCategory(tpl.category);
    setDescription(tpl.description || '');
    setContent(tpl.content);
    setIsActive(tpl.is_active);
    setRequiresProcedure(tpl.requires_procedure);
    setShowPreview(false);
    setModalOpen(true);
  };

  const insertVariable = (token: string) => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev} ${token}`);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const next = content.slice(0, start) + token + content.slice(end);
    setContent(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    }, 0);
  };

  const handleSave = async () => {
    if (!name.trim() || !content.trim()) {
      toast.error('Nombre y contenido son obligatorios');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        company_id: companyId || undefined,
        name: name.trim(),
        category,
        description: description.trim() || null,
        content,
        is_active: isActive,
        requires_procedure: requiresProcedure,
      };
      if (editing) {
        await apiClient.put(API.consents.templateById(editing.id), payload);
        toast.success('Plantilla actualizada');
      } else {
        await apiClient.post(API.consents.templates, payload);
        toast.success('Plantilla creada');
      }
      setModalOpen(false);
      await loadTemplates();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar la plantilla');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tpl: ConsentTemplateItem) => {
    if (!window.confirm(`¿Eliminar la plantilla "${tpl.name}"? Los consentimientos ya firmados conservarán su texto original.`)) {
      return;
    }
    try {
      await apiClient.delete(API.consents.templateById(tpl.id));
      toast.success('Plantilla eliminada');
      await loadTemplates();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar');
    }
  };

  const getCategoryLabel = (cat: string) => CATEGORIES.find((c) => c.value === cat)?.label || cat;

  return (
    <div className="space-y-5">
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-blue-600" />
            <div>
              <h2 className="text-lg font-semibold">Plantillas de Consentimientos Informados</h2>
              <p className="text-xs text-muted-foreground">
                Crea formatos legales con variables automáticas. Al emitirlos desde la ficha del cliente o mascota, el cliente puede firmar presencialmente o desde un enlace de WhatsApp.
              </p>
            </div>
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-1.5" />
            Nueva plantilla
          </Button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Cargando plantillas...</p>
        ) : templates.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">No hay plantillas creadas.</p>
        ) : (
          <div className="space-y-3">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-xl border border-border/70 p-4 flex flex-wrap items-start justify-between gap-4 bg-muted/15 hover:bg-muted/30 transition"
              >
                <div className="space-y-1 flex-1 min-w-[260px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-sm">{tpl.name}</h3>
                    <Badge variant="outline" className="text-[11px]">
                      {getCategoryLabel(tpl.category)}
                    </Badge>
                    {tpl.is_active ? (
                      <Badge variant="outline" className="text-[11px] border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Activa
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[11px]">
                        <XCircle className="w-3 h-3 mr-1" />
                        Inactiva
                      </Badge>
                    )}
                    {tpl.requires_procedure && (
                      <Badge variant="outline" className="text-[11px] border-amber-500/40 text-amber-700 dark:text-amber-300">
                        Pide procedimiento
                      </Badge>
                    )}
                  </div>
                  {tpl.description && (
                    <p className="text-xs text-muted-foreground">{tpl.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground/80 line-clamp-2 pt-1">
                    {tpl.content}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-muted-foreground mr-1">
                    {tpl.usage_count ?? 0} emitido(s)
                  </span>
                  <Button size="sm" variant="outline" onClick={() => openEdit(tpl)}>
                    <Pencil className="h-3.5 w-3.5 mr-1" />
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDelete(tpl)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Modal Crear / Editar Plantilla */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent
          className="flex flex-col p-0 overflow-hidden"
          style={{ width: '96vw', maxWidth: '920px', maxHeight: '92vh' }}
        >
          <DialogHeader className="px-6 py-4 border-b shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              {editing ? 'Editar plantilla de consentimiento' : 'Nueva plantilla de consentimiento'}
            </DialogTitle>
            <DialogDescription>
              Inserta variables dinámicas haciendo clic en las fichas; el sistema las llenará automáticamente al emitir.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
              <div className="space-y-1.5">
                <Label>Nombre de la plantilla *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Consentimiento de Grooming Estándar"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Categoría</Label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ConsentTemplateItem['category'])}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Descripción interna (no aparece en el PDF)</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Nota breve para saber cuándo usar esta plantilla"
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 rounded-lg border p-3 bg-muted/20">
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <span>Plantilla activa (disponible para emitir)</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <Switch checked={requiresProcedure} onCheckedChange={setRequiresProcedure} />
                <span>Exigir nombre del procedimiento al emitir</span>
              </label>
            </div>

            {/* Variables insertables */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  Variables dinámicas (clic para insertar en el cursor)
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowPreview((v) => !v)}
                  className="h-7 text-xs gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {showPreview ? 'Volver al editor' : 'Vista previa con ejemplo'}
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {VARIABLES.map((v) => (
                  <button
                    key={v.token}
                    type="button"
                    onClick={() => insertVariable(v.token)}
                    className="px-2 py-1 rounded-md border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-300 text-xs font-mono transition"
                    title={`Inserta ${v.token} (ej: ${v.sample})`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            {showPreview ? (
              <div className="rounded-xl border bg-white dark:bg-slate-950 p-5 space-y-3">
                <div className="border-b pb-2">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Vista previa del documento</p>
                  <h4 className="font-bold text-base">{name || 'Título del consentimiento'}</h4>
                </div>
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{renderPreview(content)}</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Contenido del consentimiento *</Label>
                <Textarea
                  ref={textareaRef}
                  rows={10}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Redacta el texto legal usando las variables..."
                  className="font-normal leading-relaxed"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 px-6 py-4 border-t bg-muted/20 shrink-0">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              <Save className="w-4 h-4 mr-1.5" />
              {saving ? 'Guardando...' : 'Guardar plantilla'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
