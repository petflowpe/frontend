import { Monitor, Moon, Sun, Palette, Rows3, Sparkles } from 'lucide-react';
import { Card } from '../ui/card';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import {
  useAppearance,
  PALETTE_OPTIONS,
  type Density,
} from '../../context/AppearanceContext';
import type { Theme } from '../../utils/theme';

export function AppearanceSettings() {
  const {
    mode,
    setMode,
    palette,
    setPalette,
    density,
    setDensity,
    motion,
    setMotion,
    fx,
    setFx,
  } = useAppearance();

  return (
    <div className="space-y-5">
      <Card className="p-5 border-border space-y-4">
        <div>
          <h3 className="vf-section-title">Modo de visualización</h3>
          <p className="text-sm text-muted-foreground mt-1">Claro, oscuro o según el sistema</p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {([
            ['light', 'Claro', Sun],
            ['dark', 'Oscuro', Moon],
            ['system', 'Auto', Monitor],
          ] as [Theme, string, typeof Sun][]).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`flex flex-col items-center gap-2 rounded-xl border px-3 py-3 text-sm transition-colors ${
                mode === id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:bg-muted/60'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5 border-border space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-primary" />
          <h3 className="vf-section-title">Paleta de acento</h3>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {PALETTE_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              title={p.label}
              onClick={() => setPalette(p.id)}
              className={`h-9 rounded-lg border transition-all ${
                palette === p.id ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105' : ''
              }`}
              style={{ background: p.swatch }}
              aria-label={p.label}
            />
          ))}
        </div>
      </Card>

      <Card className="p-5 border-border space-y-4">
        <div className="flex items-center gap-2">
          <Rows3 className="h-4 w-4 text-primary" />
          <h3 className="vf-section-title">Densidad</h3>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {([
            ['compact', 'Compacta'],
            ['comfortable', 'Cómoda'],
            ['spacious', 'Amplia'],
          ] as [Density, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setDensity(id)}
              className={`rounded-xl border px-3 py-2.5 text-sm ${
                density === id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:bg-muted/60'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5 border-border space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h3 className="vf-section-title">Efectos</h3>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label>Animaciones</Label>
            <p className="text-xs text-muted-foreground">Desactiva para reducir movimiento</p>
          </div>
          <Switch
            checked={motion === 'full'}
            onCheckedChange={(on) => setMotion(on ? 'full' : 'reduced')}
          />
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label>Efectos visuales</Label>
            <p className="text-xs text-muted-foreground">Brillos y degradados ambientales</p>
          </div>
          <Switch checked={fx === 'full'} onCheckedChange={(on) => setFx(on ? 'full' : 'low')} />
        </div>
      </Card>
    </div>
  );
}
