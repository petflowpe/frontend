import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Tag,
  PawPrint,
  User,
  CalendarClock,
  Briefcase,
  ClipboardList,
  Search,
  Info,
  Bell,
  Ban,
  Pencil,
  Trash2,
  X,
  Save,
  Cake,
  Syringe,
  HeartOff,
  UserPlus,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { toast } from 'sonner';
import { apiClient } from '../../utils/api/client';
import { API } from '../../utils/api/endpoints';
import {
  EntityTag,
  TagBehavior,
  TagEntityType,
  TagAssignPermission,
  TagVisibilityKey,
  TAG_COLORS,
  TAG_ICON_KEYS,
  VISIBILITY_OPTIONS,
  TABLE_VISIBILITY_KEYS,
  TagIcon,
  TagPill,
  getTagColorStyle,
} from '../tags/tagConfig';

interface TagsSettingsProps {
  companyId?: number | null;
}

const DEFAULT_VISIBILITY: TagVisibilityKey[] = [
  'record',
  'agenda',
  'queue',
  'attention',
  'sale',
  'search',
  'lists',
  'whatsapp',
];

interface AutoSummary {
  new_clients: number;
  birthday_total: number;
  birthday_clients: number;
  birthday_pets: number;
  expired_vaccines: number;
  deceased_pets: number;
}

const ENTITY_TABS: {
  key: TagEntityType;
  label: string;
  singular: string;
  plural: string;
  icon: typeof PawPrint;
  defaultIcon: string;
}[] = [
  { key: 'pet', label: 'Mascotas', singular: 'mascota', plural: 'mascotas', icon: PawPrint, defaultIcon: 'zap' },
  { key: 'client', label: 'Clientes', singular: 'cliente', plural: 'clientes', icon: User, defaultIcon: 'star' },
  { key: 'appointment', label: 'Citas', singular: 'cita', plural: 'citas', icon: CalendarClock, defaultIcon: 'clock' },
  { key: 'service', label: 'Servicios', singular: 'servicio', plural: 'servicios', icon: Briefcase, defaultIcon: 'scissors' },
  { key: 'internal', label: 'Internas', singular: 'registro', plural: 'registros', icon: ClipboardList, defaultIcon: 'flag' },
];

export function TagsSettings({ companyId }: TagsSettingsProps) {
  const [activeTab, setActiveTab] = useState<TagEntityType>('pet');
  const [search, setSearch] = useState('');
  const [tags, setTags] = useState<EntityTag[]>([]);
  const [counts, setCounts] = useState<Record<TagEntityType, number>>({
    pet: 0,
    client: 0,
    appointment: 0,
    service: 0,
    internal: 0,
  });
  const [autoSummary, setAutoSummary] = useState<AutoSummary | null>(null);
  const [syncingAuto, setSyncingAuto] = useState(false);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<EntityTag | null>(null);
  const [saving, setSaving] = useState(false);

  const [formName, setFormName] = useState('');
  const [formEntityType, setFormEntityType] = useState<TagEntityType>('pet');
  const [formColor, setFormColor] = useState('red');
  const [formIcon, setFormIcon] = useState('zap');
  const [formBehavior, setFormBehavior] = useState<TagBehavior>('show_only');
  const [formVisibility, setFormVisibility] = useState<TagVisibilityKey[]>(DEFAULT_VISIBILITY);
  const [formInstruction, setFormInstruction] = useState('');
  const [formPermission, setFormPermission] = useState<TagAssignPermission>('all');

  const fetchTags = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { entity_type: activeTab };
      if (companyId) params.company_id = companyId;
      if (search.trim()) params.search = search.trim();

      const res = await apiClient.get<{
        data: EntityTag[];
        meta?: { counts?: Record<TagEntityType, number>; auto_summary?: AutoSummary };
      }>(API.entityTags.list, params);
      const list = Array.isArray(res) ? res : res.data ?? [];
      setTags(list);
      if (!Array.isArray(res) && res.meta?.counts) {
        setCounts((prev) => ({ ...prev, ...res.meta!.counts }));
      }
      if (!Array.isArray(res) && res.meta?.auto_summary) {
        setAutoSummary(res.meta.auto_summary);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al cargar etiquetas');
    } finally {
      setLoading(false);
    }
  }, [activeTab, companyId, search]);

  const handleSyncAuto = async () => {
    setSyncingAuto(true);
    try {
      const res = await apiClient.post<{ data?: AutoSummary; message?: string }>(API.entityTags.syncAuto, {
        company_id: companyId || undefined,
      });
      if (res?.data) {
        setAutoSummary(res.data);
      }
      toast.success(res?.message || 'Etiquetas automáticas actualizadas');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudieron recalcular las automáticas');
    } finally {
      setSyncingAuto(false);
    }
  };

  useEffect(() => {
    fetchTags();
  }, [fetchTags]);

  const openCreateModal = () => {
    const tabMeta = ENTITY_TABS.find((t) => t.key === activeTab);
    setEditingTag(null);
    setFormName('');
    setFormEntityType(activeTab);
    setFormColor('red');
    setFormIcon(tabMeta?.defaultIcon || 'tag');
    setFormBehavior('show_only');
    setFormVisibility([...DEFAULT_VISIBILITY]);
    setFormInstruction('');
    setFormPermission('all');
    setModalOpen(true);
  };

  const openEditModal = (tag: EntityTag) => {
    setEditingTag(tag);
    setFormName(tag.name);
    setFormEntityType(tag.entity_type);
    setFormColor(tag.color || 'red');
    setFormIcon(tag.icon || 'tag');
    setFormBehavior(tag.behavior || 'show_only');
    setFormVisibility(
      tag.visibility && tag.visibility.length > 0
        ? Array.from(new Set<TagVisibilityKey>(['record', ...tag.visibility]))
        : [...DEFAULT_VISIBILITY]
    );
    setFormInstruction(tag.instruction || '');
    setFormPermission(tag.assign_permission || 'all');
    setModalOpen(true);
  };

  const toggleVisibility = (key: TagVisibilityKey) => {
    if (key === 'record') return;
    setFormVisibility((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      toast.error('Ingresa el nombre de la etiqueta');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        company_id: companyId || undefined,
        name: formName.trim(),
        entity_type: formEntityType,
        color: formColor,
        icon: formIcon,
        behavior: formBehavior,
        visibility: Array.from(new Set<TagVisibilityKey>(['record', ...formVisibility])),
        instruction: formInstruction.trim() || null,
        assign_permission: formPermission,
      };

      if (editingTag) {
        await apiClient.put(API.entityTags.update(editingTag.id), payload);
        toast.success('Etiqueta actualizada');
      } else {
        await apiClient.post(API.entityTags.create, payload);
        toast.success('Etiqueta creada');
      }
      setModalOpen(false);
      await fetchTags();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar la etiqueta');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tag: EntityTag) => {
    const usage = tag.usage_count ?? 0;
    const msg =
      usage > 0
        ? `¿Eliminar la etiqueta "${tag.name}"? Está en uso en ${usage} registro(s) y se quitará de todos.`
        : `¿Eliminar la etiqueta "${tag.name}"?`;
    if (!window.confirm(msg)) return;

    try {
      await apiClient.delete(API.entityTags.delete(tag.id));
      toast.success('Etiqueta eliminada');
      await fetchTags();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo eliminar');
    }
  };

  const renderBehaviorCell = (behavior: TagBehavior) => {
    if (behavior === 'block_booking') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-800 text-white">
            <Ban className="w-3.5 h-3.5" />
          </span>
          Bloquea agendar
        </span>
      );
    }
    if (behavior === 'alert_on_open') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-50 text-red-600">
            <Bell className="w-3.5 h-3.5" />
          </span>
          Aviso al abrir
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-600">
          <Tag className="w-3.5 h-3.5" />
        </span>
        Solo se muestra
      </span>
    );
  };

  const formatUsage = (tag: EntityTag) => {
    const count = tag.usage_count ?? 0;
    if (count === 0) return <span className="text-slate-400">Sin uso</span>;
    const tabMeta = ENTITY_TABS.find((t) => t.key === tag.entity_type);
    const label = tabMeta ? (count === 1 ? tabMeta.singular : tabMeta.plural) : 'registros';
    return `${count} ${label}`;
  };

  const previewColor = getTagColorStyle(formColor, formBehavior);
  const usageCount = editingTag?.usage_count ?? 0;
  const typeLocked = Boolean(editingTag && usageCount > 0);

  return (
    <div className="space-y-4">
      {/* Barra superior estilo imagen */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#2b6cb0] hover:bg-[#235790] text-white text-sm font-medium shadow-sm transition"
            title="Crear nueva etiqueta"
          >
            <Plus className="w-4 h-4 bg-white text-[#2b6cb0] rounded-full p-0.5" />
            <Tag className="w-4 h-4" />
          </button>

          <div className="inline-flex flex-wrap items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1 gap-1">
            {ENTITY_TABS.map((tab) => {
              const IconComp = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition ${
                    active
                      ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5" />
                  {tab.label}
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-xs font-semibold ${
                      active ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {counts[tab.key] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar..."
            className="pl-9 rounded-full bg-white dark:bg-slate-900"
          />
        </div>
      </div>

      {/* Info banner */}
      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
        <Info className="w-4 h-4 text-slate-500 shrink-0" />
        <span>Todas las clínicas empiezan con esta lista sugerida: la editan, la borran o agregan las suyas.</span>
      </div>

      {/* Tabla principal */}
      <div className="rounded-xl border bg-white dark:bg-slate-900 overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-slate-50/80 dark:bg-slate-800/60 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <th className="py-3 px-4">Etiqueta</th>
              <th className="py-3 px-4">Instrucción para el equipo</th>
              <th className="py-3 px-4">Qué hace</th>
              <th className="py-3 px-4">Dónde se ve</th>
              <th className="py-3 px-4">En uso</th>
              <th className="py-3 px-4">Quién la pone</th>
              <th className="py-3 px-4 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  Cargando etiquetas…
                </td>
              </tr>
            ) : tags.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  No hay etiquetas en esta sección. Usa el botón <strong>+</strong> para crear una.
                </td>
              </tr>
            ) : (
              tags.map((tag) => (
                <tr key={tag.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 whitespace-nowrap">
                    <TagPill tag={tag} />
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-md">
                    {tag.instruction || <span className="text-slate-400">—</span>}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">{renderBehaviorCell(tag.behavior)}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {TABLE_VISIBILITY_KEYS.map((vKey) => {
                        const opt = VISIBILITY_OPTIONS.find((o) => o.key === vKey)!;
                        const active = (tag.visibility ?? []).includes(vKey);
                        const IconComp = opt.icon;
                        return (
                          <span
                            key={vKey}
                            title={opt.label}
                            className={`inline-flex items-center justify-center w-6 h-6 rounded border text-xs ${
                              active
                                ? 'bg-blue-50 border-blue-200 text-blue-600'
                                : 'bg-slate-50 border-slate-200 text-slate-300'
                            }`}
                          >
                            <IconComp className="w-3.5 h-3.5" />
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600">
                    {formatUsage(tag)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600">
                    {tag.assign_permission === 'config_only' ? 'Solo Config' : 'Todos'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(tag)}
                        className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-600"
                        title="Editar etiqueta"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tag)}
                        className="p-1.5 rounded-md border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-500"
                        title="Eliminar etiqueta"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer de etiquetas automáticas (activas en vivo) */}
      <div className="rounded-xl border bg-slate-50/70 dark:bg-slate-900/60 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            <strong className="text-slate-800 dark:text-slate-200">
              Automáticas: las calcula y aplica el sistema en tiempo real
            </strong>
            <span>· se muestran automáticamente en fichas de clientes y mascotas · «Moroso» se coloca a mano</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleSyncAuto}
            disabled={syncingAuto}
            className="h-7 text-xs gap-1.5"
          >
            <RefreshCw className={`w-3 h-3 ${syncingAuto ? 'animate-spin' : ''}`} />
            Recalcular ahora
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-dashed border-blue-300 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200">
            <UserPlus className="w-3.5 h-3.5 text-blue-600" />
            <strong>Cliente nuevo</strong> · sin citas completadas previas
            {autoSummary && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-700 font-semibold">
                {autoSummary.new_clients}
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-dashed border-pink-300 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200">
            <Cake className="w-3.5 h-3.5 text-pink-600" />
            <strong>Cumpleaños</strong> · esta semana (clientes y mascotas)
            {autoSummary && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-pink-100 text-pink-700 font-semibold">
                {autoSummary.birthday_total}
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-dashed border-red-300 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200">
            <Syringe className="w-3.5 h-3.5 text-red-600" />
            <strong>Vacuna vencida</strong> · refuerzo vencido
            {autoSummary && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-red-100 text-red-700 font-semibold">
                {autoSummary.expired_vaccines}
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-dashed border-slate-400 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200">
            <HeartOff className="w-3.5 h-3.5 text-slate-500" />
            <strong>Fallecido</strong>
            {autoSummary && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 font-semibold">
                {autoSummary.deceased_pets}
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Modal Crear / Editar Etiqueta */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent
          className="flex flex-col p-0 overflow-hidden"
          style={{ width: '96vw', maxWidth: '820px', maxHeight: '90vh' }}
        >
          <DialogHeader className="px-6 py-4 border-b">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Tag className="w-4 h-4 text-slate-700" />
              {editingTag ? 'Editar etiqueta' : 'Nueva etiqueta'}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Columna izquierda */}
              <div className="md:col-span-7 space-y-5">
                <div className="space-y-1.5">
                  <Label>Nombre</Label>
                  <Input
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Ej. Muerde, VIP, Pago adelantado"
                    maxLength={80}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Para</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {ENTITY_TABS.map((tab) => {
                      const IconComp = tab.icon;
                      const selected = formEntityType === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          disabled={typeLocked}
                          onClick={() => setFormEntityType(tab.key)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
                            selected
                              ? 'bg-blue-50 border-blue-400 text-blue-700'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                          } ${typeLocked ? 'opacity-70 cursor-not-allowed' : ''}`}
                        >
                          <IconComp className="w-3.5 h-3.5" />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                  {typeLocked && (
                    <p className="text-xs text-slate-400">No se cambia: ya está puesta.</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Color</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    {TAG_COLORS.map((c) => {
                      const selected = formColor === c.key;
                      return (
                        <button
                          key={c.key}
                          type="button"
                          onClick={() => setFormColor(c.key)}
                          title={c.label}
                          className={`w-8 h-8 rounded-lg transition flex items-center justify-center ${
                            selected ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.swatch }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Ícono</Label>
                  <div className="grid grid-cols-11 gap-1.5">
                    {TAG_ICON_KEYS.map((iconKey) => {
                      const selected = formIcon === iconKey;
                      return (
                        <button
                          key={iconKey}
                          type="button"
                          onClick={() => setFormIcon(iconKey)}
                          className={`h-9 rounded-md border flex items-center justify-center transition ${
                            selected
                              ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <TagIcon name={iconKey} className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Qué hace</Label>
                  <div className="space-y-2">
                    {[
                      {
                        value: 'show_only' as TagBehavior,
                        title: 'Solo se muestra',
                        desc: 'Etiqueta de color en los lugares marcados abajo.',
                        icon: Tag,
                      },
                      {
                        value: 'alert_on_open' as TagBehavior,
                        title: 'Aviso al abrir',
                        desc: 'Además sale un aviso con la instrucción al abrir la ficha, y la atención, la venta o la cita si están marcadas abajo. Una vez al día por usuario.',
                        icon: Bell,
                      },
                      {
                        value: 'block_booking' as TagBehavior,
                        title: 'Bloquea agendar',
                        desc: 'No deja guardar citas nuevas, salvo a quien tiene permiso Config. La venta solo avisa.',
                        icon: Ban,
                      },
                    ].map((opt) => {
                      const IconComp = opt.icon;
                      const selected = formBehavior === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setFormBehavior(opt.value)}
                          className={`w-full text-left p-3 rounded-lg border transition flex items-start gap-2.5 ${
                            selected
                              ? 'border-blue-500 bg-blue-50/40 ring-1 ring-blue-500'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <IconComp className="w-4 h-4 mt-0.5 shrink-0 text-slate-700" />
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{opt.title}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Dónde se ve</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {VISIBILITY_OPTIONS.map((opt) => {
                      const IconComp = opt.icon;
                      const checked = opt.alwaysOn || formVisibility.includes(opt.key);
                      return (
                        <label
                          key={opt.key}
                          className={`flex items-center gap-2 text-sm select-none ${
                            opt.alwaysOn ? 'text-slate-400 cursor-not-allowed' : 'text-slate-700 cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={opt.alwaysOn}
                            onChange={() => toggleVisibility(opt.key)}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <IconComp className="w-4 h-4 text-slate-500 shrink-0" />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Instrucción para el equipo</Label>
                  <Textarea
                    value={formInstruction}
                    onChange={(e) => setFormInstruction(e.target.value)}
                    placeholder="Qué hacer cuando la ven. Sale en el aviso y al pasar el mouse."
                    rows={3}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Quién puede ponerla y quitarla</Label>
                  <select
                    value={formPermission}
                    onChange={(e) => setFormPermission(e.target.value as TagAssignPermission)}
                    className="w-full px-3 py-2 border rounded-md text-sm bg-white dark:bg-slate-900"
                  >
                    <option value="all">Cualquier usuario</option>
                    <option value="config_only">Solo Config</option>
                  </select>
                </div>
              </div>

              {/* Columna derecha: Vista previa + Buenas prácticas */}
              <div className="md:col-span-5 space-y-4">
                <div className="rounded-xl border bg-slate-50/70 p-4 space-y-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Vista previa
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500">Ficha, atención, venta</div>
                    <TagPill
                      tag={{
                        name: formName.trim() || 'Etiqueta',
                        color: formColor,
                        icon: formIcon,
                        instruction: formInstruction.trim() || null,
                        behavior: formBehavior,
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500">Agenda, cola, búsqueda</div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded border ${previewColor.miniIcon}`}
                      >
                        <TagIcon name={formIcon} className="w-3.5 h-3.5" />
                      </span>
                      <span>Rocky - Pérez</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs text-slate-500">Al pasar el mouse</div>
                    <div className="text-xs text-slate-700 leading-relaxed">
                      <strong>{formName.trim() || 'Etiqueta'}</strong>
                      {formInstruction.trim() ? ` — ${formInstruction.trim()}` : ' — Sin instrucción'}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border bg-white p-4 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Buenas prácticas
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Nombres cortos (1 a 3 palabras). Rojo para lo que puede lastimar a alguien o
                    costar dinero. «Aviso al abrir» solo en lo que el equipo no debe pasar por alto:
                    si todo avisa, nadie lee.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="px-6 py-3.5 border-t bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {editingTag
                ? `En uso en ${usageCount} ${
                    editingTag.entity_type === 'client' ? 'cliente(s)' : 'mascota(s)'
                  }; los cambios se ven en todas.`
                : 'La etiqueta quedará disponible de inmediato para el equipo.'}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                <X className="w-4 h-4 mr-1" />
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="bg-[#2b6cb0] hover:bg-[#235790] text-white"
              >
                <Save className="w-4 h-4 mr-1" />
                {saving ? 'Guardando…' : 'Guardar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
