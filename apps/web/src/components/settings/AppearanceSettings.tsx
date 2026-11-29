import { Check, Moon, Sun } from 'lucide-react';
import './settings.css';

export type ColorScheme = 'light' | 'dark';

interface AppearanceSettingsProps {
  theme: ColorScheme;
  accent: string;
  onThemeChange: (theme: ColorScheme) => void;
  onAccentChange: (accent: string) => void;
  onResetAccent: () => void;
  customAccent: boolean;
}

const themes = [
  { id: 'light', label: 'Claro', Icon: Sun },
  { id: 'dark', label: 'Escuro', Icon: Moon },
] as const;

export function AppearanceSettings({ theme, accent, onThemeChange, onAccentChange, onResetAccent, customAccent }: AppearanceSettingsProps) {
  return (
    <section className="panel appearance-panel" aria-labelledby="appearance-title">
      <h2 className="panel-title" id="appearance-title">Aparência</h2>
      <div className="theme-options" role="group" aria-label="Tema da interface">
        {themes.map(({ id, label, Icon }) => (
          <button key={id} className="theme-card" type="button" aria-pressed={theme === id} onClick={() => onThemeChange(id)}>
            <span className={`theme-sample sample-${id}`} aria-hidden="true"><i /><span><b /><b /></span></span>
            <span className="theme-label"><Icon size={19} aria-hidden="true" />{label}<Check className="theme-selected" size={17} aria-hidden="true" /></span>
          </button>
        ))}
      </div>
      <div className="accent-setting">
        <label htmlFor="panorama-accent">Cor de destaque</label>
        <input id="panorama-accent" type="color" value={accent} onChange={(event) => onAccentChange(event.target.value)} />
        {customAccent && <button className="text-link" type="button" onClick={onResetAccent}>Restaurar padrão</button>}
      </div>
    </section>
  );
}
