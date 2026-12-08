import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  applyTheme,
  getStoredTheme,
  setTheme as persistThemeMode,
  subscribeToSystemPreference,
  type Theme,
} from '../utils/theme';

export type ColorPalette =
  | 'violet'
  | 'ocean'
  | 'indigo'
  | 'emerald'
  | 'rose'
  | 'amber'
  | 'teal'
  | 'slate';

export type Density = 'compact' | 'comfortable' | 'spacious';
export type FxIntensity = 'full' | 'low';
export type MotionPref = 'full' | 'reduced';

const STORAGE_KEY = 'vetflow-appearance';

export const PALETTE_OPTIONS: { id: ColorPalette; label: string; swatch: string }[] = [
  { id: 'violet', label: 'Violet Premium', swatch: '#7c3aed' },
  { id: 'ocean', label: 'Ocean Blue', swatch: '#0284c7' },
  { id: 'indigo', label: 'Indigo', swatch: '#4f46e5' },
  { id: 'emerald', label: 'Emerald', swatch: '#059669' },
  { id: 'rose', label: 'Rose', swatch: '#e11d48' },
  { id: 'amber', label: 'Amber', swatch: '#d97706' },
  { id: 'teal', label: 'Teal', swatch: '#0d9488' },
  { id: 'slate', label: 'Slate', swatch: '#475569' },
];

interface AppearanceState {
  mode: Theme;
  palette: ColorPalette;
  density: Density;
  sidebarCollapsed: boolean;
  motion: MotionPref;
  fx: FxIntensity;
}

interface AppearanceContextValue extends AppearanceState {
  setMode: (mode: Theme) => void;
  setPalette: (palette: ColorPalette) => void;
  setDensity: (density: Density) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMotion: (motion: MotionPref) => void;
  setFx: (fx: FxIntensity) => void;
}

const defaults: AppearanceState = {
  mode: 'system',
  palette: 'violet',
  density: 'comfortable',
  sidebarCollapsed: false,
  motion: 'full',
  fx: 'full',
};

function readStored(): AppearanceState {
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...defaults, mode: getStoredTheme() };
    }
    const parsed = JSON.parse(raw) as Partial<AppearanceState>;
    return {
      mode: parsed.mode ?? getStoredTheme(),
      palette: parsed.palette ?? 'violet',
      density: parsed.density ?? 'comfortable',
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      motion: parsed.motion ?? 'full',
      fx: parsed.fx ?? 'full',
    };
  } catch {
    return { ...defaults, mode: getStoredTheme() };
  }
}

function applyDom(state: AppearanceState) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  applyTheme(state.mode);
  root.setAttribute('data-palette', state.palette);
  root.setAttribute('data-density', state.density);
  root.setAttribute('data-motion', state.motion);
  root.setAttribute('data-fx', state.fx);
  root.setAttribute('data-sidebar', state.sidebarCollapsed ? 'collapsed' : 'expanded');
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppearanceState>(() => {
    const initial = readStored();
    applyDom(initial);
    return initial;
  });

  const commit = useCallback((next: AppearanceState) => {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore quota */
    }
    persistThemeMode(next.mode);
    applyDom(next);
  }, []);

  useEffect(() => {
    applyDom(state);
    if (state.mode !== 'system') return;
    return subscribeToSystemPreference(() => applyTheme('system'));
  }, [state.mode]);

  const value = useMemo<AppearanceContextValue>(
    () => ({
      ...state,
      setMode: (mode) => commit({ ...state, mode }),
      setPalette: (palette) => commit({ ...state, palette }),
      setDensity: (density) => commit({ ...state, density }),
      setSidebarCollapsed: (sidebarCollapsed) => commit({ ...state, sidebarCollapsed }),
      toggleSidebarCollapsed: () => commit({ ...state, sidebarCollapsed: !state.sidebarCollapsed }),
      setMotion: (motion) => commit({ ...state, motion }),
      setFx: (fx) => commit({ ...state, fx }),
    }),
    [state, commit]
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    throw new Error('useAppearance debe usarse dentro de AppearanceProvider');
  }
  return ctx;
}

/** Seguro fuera del provider (p.ej. login): lee solo mode legacy */
export function useAppearanceOptional() {
  return useContext(AppearanceContext);
}
