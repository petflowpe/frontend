import React from 'react';
import {
  Zap,
  Shield,
  AlertTriangle,
  Hand,
  HeartPulse,
  BriefcaseMedical,
  Bath,
  Scissors,
  Clock,
  Users,
  PawPrint,
  Star,
  Gem,
  Banknote,
  CreditCard,
  Ban,
  Frown,
  MessageCircle,
  Flag,
  Tag,
  EyeOff,
  Megaphone,
  Calendar,
  FileText,
  ShoppingCart,
  Search,
  ListFilter,
} from 'lucide-react';

export type TagEntityType = 'pet' | 'client' | 'appointment' | 'service' | 'internal';
export type TagBehavior = 'show_only' | 'alert_on_open' | 'block_booking';
export type TagAssignPermission = 'all' | 'config_only';
export type TagVisibilityKey =
  | 'record'
  | 'agenda'
  | 'queue'
  | 'attention'
  | 'sale'
  | 'search'
  | 'lists'
  | 'whatsapp';

export interface EntityTag {
  id: number;
  company_id: number;
  name: string;
  entity_type: TagEntityType;
  color: string;
  icon: string;
  behavior: TagBehavior;
  visibility: TagVisibilityKey[];
  instruction: string | null;
  assign_permission: TagAssignPermission;
  sort_order: number;
  usage_count?: number;
  is_auto?: boolean;
  auto_key?: string;
}

export interface EntityTagLog {
  id: number;
  entity_tag_id: number | null;
  tag_name: string;
  tag_color: string;
  tag_icon: string;
  entity_type: TagEntityType;
  entity_id: number;
  action: 'added' | 'removed';
  user_id: number | null;
  user_name: string | null;
  created_at: string;
}

export const TAG_COLORS: {
  key: string;
  label: string;
  swatch: string;
  pill: string;
  solidPill: string;
  miniIcon: string;
}[] = [
  {
    key: 'red',
    label: 'Rojo',
    swatch: '#dc2626',
    pill: 'bg-red-50 text-red-700 border-red-300',
    solidPill: 'bg-red-600 text-white border-red-700',
    miniIcon: 'bg-red-50 text-red-600 border-red-200',
  },
  {
    key: 'orange',
    label: 'Naranja',
    swatch: '#ea580c',
    pill: 'bg-orange-50 text-orange-700 border-orange-300',
    solidPill: 'bg-orange-600 text-white border-orange-700',
    miniIcon: 'bg-orange-50 text-orange-600 border-orange-200',
  },
  {
    key: 'amber',
    label: 'Ámbar',
    swatch: '#ca8a04',
    pill: 'bg-amber-50 text-amber-800 border-amber-300',
    solidPill: 'bg-amber-600 text-white border-amber-700',
    miniIcon: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    key: 'green',
    label: 'Verde',
    swatch: '#16a34a',
    pill: 'bg-green-50 text-green-700 border-green-300',
    solidPill: 'bg-green-600 text-white border-green-700',
    miniIcon: 'bg-green-50 text-green-600 border-green-200',
  },
  {
    key: 'teal',
    label: 'Turquesa',
    swatch: '#0d9488',
    pill: 'bg-teal-50 text-teal-700 border-teal-300',
    solidPill: 'bg-teal-600 text-white border-teal-700',
    miniIcon: 'bg-teal-50 text-teal-600 border-teal-200',
  },
  {
    key: 'blue',
    label: 'Azul',
    swatch: '#2563eb',
    pill: 'bg-blue-50 text-blue-700 border-blue-300',
    solidPill: 'bg-blue-600 text-white border-blue-700',
    miniIcon: 'bg-blue-50 text-blue-600 border-blue-200',
  },
  {
    key: 'indigo',
    label: 'Índigo',
    swatch: '#4f46e5',
    pill: 'bg-indigo-50 text-indigo-700 border-indigo-300',
    solidPill: 'bg-indigo-600 text-white border-indigo-700',
    miniIcon: 'bg-indigo-50 text-indigo-600 border-indigo-200',
  },
  {
    key: 'purple',
    label: 'Morado',
    swatch: '#9333ea',
    pill: 'bg-purple-50 text-purple-700 border-purple-300',
    solidPill: 'bg-purple-600 text-white border-purple-700',
    miniIcon: 'bg-purple-50 text-purple-600 border-purple-200',
  },
  {
    key: 'pink',
    label: 'Rosa',
    swatch: '#db2777',
    pill: 'bg-pink-50 text-pink-700 border-pink-300',
    solidPill: 'bg-pink-600 text-white border-pink-700',
    miniIcon: 'bg-pink-50 text-pink-600 border-pink-200',
  },
  {
    key: 'slate',
    label: 'Gris oscuro',
    swatch: '#334155',
    pill: 'bg-slate-100 text-slate-700 border-slate-300',
    solidPill: 'bg-slate-700 text-white border-slate-800',
    miniIcon: 'bg-slate-100 text-slate-700 border-slate-300',
  },
];

export const TAG_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  zap: Zap,
  shield: Shield,
  'alert-triangle': AlertTriangle,
  hand: Hand,
  'heart-pulse': HeartPulse,
  'briefcase-medical': BriefcaseMedical,
  bath: Bath,
  scissors: Scissors,
  clock: Clock,
  users: Users,
  'paw-print': PawPrint,
  star: Star,
  gem: Gem,
  banknote: Banknote,
  'credit-card': CreditCard,
  ban: Ban,
  frown: Frown,
  'message-circle': MessageCircle,
  flag: Flag,
  tag: Tag,
  'eye-off': EyeOff,
  megaphone: Megaphone,
};

export const TAG_ICON_KEYS = Object.keys(TAG_ICON_MAP);

export const VISIBILITY_OPTIONS: {
  key: TagVisibilityKey;
  label: string;
  alwaysOn?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'record', label: 'Ficha e historia (siempre)', alwaysOn: true, icon: PawPrint },
  { key: 'agenda', label: 'Agenda y detalle de cita', icon: Calendar },
  { key: 'queue', label: 'Cola de grooming y médica', icon: Scissors },
  { key: 'attention', label: 'Atención', icon: FileText },
  { key: 'sale', label: 'Venta', icon: ShoppingCart },
  { key: 'search', label: 'Búsqueda de pacientes', icon: Search },
  { key: 'lists', label: 'Listas y filtros', icon: ListFilter },
  { key: 'whatsapp', label: 'Bandeja de WhatsApp', icon: MessageCircle },
];

export const TABLE_VISIBILITY_KEYS: TagVisibilityKey[] = [
  'agenda',
  'queue',
  'attention',
  'sale',
  'search',
  'lists',
  'whatsapp',
];

export function getTagColorStyle(color: string, behavior?: TagBehavior) {
  const found = TAG_COLORS.find((c) => c.key === color) ?? TAG_COLORS[0];
  if (behavior === 'block_booking' && color === 'slate') {
    return { ...found, pill: found.solidPill };
  }
  return found;
}

export function TagIcon({ name, className = 'w-3.5 h-3.5' }: { name: string; className?: string }) {
  const Comp = TAG_ICON_MAP[name] ?? Tag;
  return <Comp className={className} />;
}

export function TagPill({
  tag,
  onRemove,
  className = '',
}: {
  tag: Pick<EntityTag, 'name' | 'color' | 'icon' | 'instruction'> & { behavior?: TagBehavior; is_auto?: boolean };
  onRemove?: () => void;
  className?: string;
}) {
  const style = getTagColorStyle(tag.color, tag.behavior);
  const titleText = tag.instruction ? `${tag.name} — ${tag.instruction}` : tag.name;

  return (
    <span
      title={titleText}
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border ${tag.is_auto ? 'border-dashed' : ''} text-xs font-semibold leading-5 select-none ${style.pill} ${className}`}
    >
      <TagIcon name={tag.icon} className="w-3.5 h-3.5 shrink-0" />
      <span>{tag.name}</span>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-0.5 rounded-full hover:bg-black/10 px-1 leading-none"
          title="Quitar etiqueta"
        >
          ×
        </button>
      )}
    </span>
  );
}
