import { useState, useEffect, useCallback, useRef } from 'react';
import { Tag, Plus, History, X, PlusCircle, MinusCircle, Check } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../../utils/api/client';
import { API } from '../../utils/api/endpoints';
import { EntityTag, EntityTagLog, TagEntityType, TagPill } from './tagConfig';

interface EntityTagsBarProps {
  entityType: TagEntityType;
  entityId?: number | string | null;
  entityName?: string;
  companyId?: number | null;
  compact?: boolean;
  showTitle?: boolean;
  triggerOpenAlerts?: boolean;
  className?: string;
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function EntityTagsBar({
  entityType,
  entityId,
  entityName = '',
  companyId,
  compact = false,
  showTitle = true,
  triggerOpenAlerts = true,
  className = '',
}: EntityTagsBarProps) {
  const [assigned, setAssigned] = useState<EntityTag[]>([]);
  const [available, setAvailable] = useState<EntityTag[]>([]);
  const [canConfig, setCanConfig] = useState(true);
  const [loading, setLoading] = useState(false);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [logs, setLogs] = useState<EntityTagLog[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [busyTagId, setBusyTagId] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const numericId = entityId ? Number(entityId) : 0;

  const fetchEntityTags = useCallback(async () => {
    if (!numericId) return;
    setLoading(true);
    try {
      const params: Record<string, number> = {};
      if (companyId) params.company_id = companyId;
      const res = await apiClient.get<{
        data?: { assigned: EntityTag[]; available: EntityTag[]; can_config?: boolean };
        assigned?: EntityTag[];
        available?: EntityTag[];
        can_config?: boolean;
      }>(API.entityTags.forEntity(entityType, numericId), params);

      const payload = res?.data ?? res;
      const assignedList = payload?.assigned ?? [];
      setAssigned(assignedList);
      setAvailable(payload?.available ?? []);
      setCanConfig(payload?.can_config ?? true);

      // Aviso al abrir (una vez al día por usuario + entidad + etiqueta)
      if (triggerOpenAlerts && assignedList.length > 0 && typeof window !== 'undefined') {
        const today = new Date().toISOString().slice(0, 10);
        assignedList
          .filter((t) => t.behavior === 'alert_on_open')
          .forEach((t) => {
            const key = `petflow_tag_alert_${entityType}_${numericId}_${t.id}_${today}`;
            if (!localStorage.getItem(key)) {
              localStorage.setItem(key, '1');
              toast.warning(`${t.name}${entityName ? ` (${entityName})` : ''}`, {
                description: t.instruction || 'Revisar etiqueta de aviso en la ficha.',
                duration: 6000,
              });
            }
          });
      }
    } catch {
      /* silencioso si el usuario no tiene acceso o falla */
    } finally {
      setLoading(false);
    }
  }, [entityType, numericId, companyId, triggerOpenAlerts, entityName]);

  useEffect(() => {
    fetchEntityTags();
  }, [fetchEntityTags]);

  // Cerrar popovers al hacer clic fuera
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
        setHistoryOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const loadHistory = async () => {
    if (!numericId) return;
    setLoadingHistory(true);
    try {
      const params: Record<string, number> = {};
      if (companyId) params.company_id = companyId;
      const res = await apiClient.get<{ data?: EntityTagLog[] } | EntityTagLog[]>(
        API.entityTags.history(entityType, numericId),
        params
      );
      setLogs(Array.isArray(res) ? res : res?.data ?? []);
    } catch {
      setLogs([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleToggleHistory = () => {
    const next = !historyOpen;
    setPickerOpen(false);
    setHistoryOpen(next);
    if (next) {
      loadHistory();
    }
  };

  const handleToggleTag = async (tag: EntityTag) => {
    if (!numericId || busyTagId === tag.id) return;
    if (tag.assign_permission === 'config_only' && !canConfig) {
      toast.error('Solo usuarios con permiso de Configuración pueden modificar esta etiqueta.');
      return;
    }

    const isAssigned = assigned.some((t) => t.id === tag.id);
    setBusyTagId(tag.id);
    try {
      if (isAssigned) {
        await apiClient.delete(API.entityTags.detach(entityType, numericId, tag.id));
        setAssigned((prev) => prev.filter((t) => t.id !== tag.id));
      } else {
        await apiClient.post(API.entityTags.attach(entityType, numericId), {
          tag_id: tag.id,
          company_id: companyId || undefined,
        });
        setAssigned((prev) => (prev.some((t) => t.id === tag.id) ? prev : [...prev, tag]));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo actualizar la etiqueta');
    } finally {
      setBusyTagId(null);
    }
  };

  if (!numericId) return null;

  // Agrupar historial por etiqueta para mostrar estilo imagen 6
  const groupedLogs = logs.reduce<
    { key: string; tag_name: string; tag_color: string; tag_icon: string; items: EntityTagLog[] }[]
  >((acc, log) => {
    const key = `${log.entity_tag_id ?? 'x'}_${log.tag_name}`;
    let group = acc.find((g) => g.key === key);
    if (!group) {
      group = {
        key,
        tag_name: log.tag_name,
        tag_color: log.tag_color,
        tag_icon: log.tag_icon,
        items: [],
      };
      acc.push(group);
    }
    group.items.push(log);
    return acc;
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {showTitle && !compact && (
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-blue-900 dark:text-blue-200">
            <Tag className="w-3.5 h-3.5 text-blue-700 dark:text-blue-300" />
            <span>Etiquetas</span>
          </div>
          <button
            type="button"
            onClick={handleToggleHistory}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            title="Historial de etiquetas"
          >
            <History className="w-3.5 h-3.5" />
            <span>Historial</span>
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {assigned.length === 0 && !loading && !compact && (
          <span className="text-xs text-slate-400 mr-1">Sin etiquetas</span>
        )}

        {assigned.map((tag) => (
          <TagPill
            key={tag.id}
            tag={tag}
            onRemove={
              tag.is_auto || (tag.assign_permission === 'config_only' && !canConfig)
                ? undefined
                : () => handleToggleTag(tag)
            }
          />
        ))}

        <button
          type="button"
          onClick={() => {
            setHistoryOpen(false);
            setPickerOpen((v) => !v);
          }}
          className={
            compact
              ? 'inline-flex items-center justify-center w-6 h-6 rounded-md border border-dashed border-slate-300 text-slate-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/50 transition'
              : 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border border-dashed border-blue-400 bg-blue-50/50 text-blue-700 hover:bg-blue-100/60 text-xs font-medium transition'
          }
          title="Agregar o quitar etiquetas"
        >
          <Plus className="w-3.5 h-3.5" />
          {!compact && <span>Etiqueta</span>}
        </button>

        {compact && (
          <button
            type="button"
            onClick={handleToggleHistory}
            className="inline-flex items-center justify-center w-6 h-6 rounded-md border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            title="Historial de etiquetas"
          >
            <History className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Popover selector de etiquetas (Imagen 5) */}
      {pickerOpen && (
        <div className="absolute left-0 top-full mt-2 z-50 w-72 rounded-xl border bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b bg-slate-50/80 dark:bg-slate-800/80">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200 truncate">
              <Tag className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">
                ETIQUETAS{entityName ? ` DE ${entityName.toUpperCase()}` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="text-slate-400 hover:text-slate-700 p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 max-h-72 overflow-y-auto space-y-2">
            {available.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                No hay etiquetas configuradas.
              </p>
            ) : (
              available.map((tag) => {
                const isSelected = assigned.some((t) => t.id === tag.id);
                const locked = tag.assign_permission === 'config_only' && !canConfig;
                return (
                  <button
                    key={tag.id}
                    type="button"
                    disabled={busyTagId === tag.id || locked}
                    onClick={() => handleToggleTag(tag)}
                    className={`w-full flex items-center justify-between gap-2 p-1.5 rounded-lg transition text-left ${
                      isSelected ? 'bg-blue-50/70 dark:bg-blue-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                    } ${locked ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <TagPill tag={tag} />
                    {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Popover historial de etiquetas (Imagen 6) */}
      {historyOpen && (
        <div className="absolute left-0 top-full mt-2 z-50 w-80 rounded-xl border bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b bg-slate-50/80 dark:bg-slate-800/80">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200 truncate">
              <History className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">
                HISTORIAL DE ETIQUETAS{entityName ? ` · ${entityName.toUpperCase()}` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="text-slate-400 hover:text-slate-700 p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {loadingHistory ? (
              <p className="text-xs text-slate-400 text-center py-4">Cargando historial…</p>
            ) : groupedLogs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                Sin movimientos registrados.
              </p>
            ) : (
              groupedLogs.map((group) => (
                <div key={group.key} className="py-2.5 first:pt-0 last:pb-0 space-y-2">
                  <TagPill
                    tag={{
                      name: group.tag_name,
                      color: group.tag_color,
                      icon: group.tag_icon,
                      instruction: null,
                    }}
                  />
                  <div className="space-y-1 pl-0.5">
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400"
                      >
                        {item.action === 'added' ? (
                          <PlusCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <MinusCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span>
                          {item.action === 'added' ? 'Puesta' : 'Quitada'} por{' '}
                          <strong className="font-medium text-slate-800 dark:text-slate-200">
                            {item.user_name || 'Sistema'}
                          </strong>{' '}
                          · {formatDateShort(item.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
