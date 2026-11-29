import { useLayoutEffect, useState, type CSSProperties } from 'react';
import type { ColorScheme } from '../components/settings/AppearanceSettings';

const themeKey = 'dashylife-panorama-theme';
const accentKey = 'dashylife-panorama-accent';
const defaultAccents = { light: '#a33928', dark: '#ffbf9f' };
const palette = {
  light: { surface: '#f0f1ed', toward: 0 },
  dark: { surface: '#2b3546', toward: 255 },
};

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // A sessão ainda permite personalizar quando o navegador bloqueia armazenamento.
  }
}

function savedAccent() {
  const stored = read(accentKey);
  // Carrega a cor escolhida no layout anterior só enquanto o Panorama não tem preferência.
  const previous = read('dashylife-appearance') === 'minimal' ? 'minimal' : 'warm';
  const value = stored ?? read(`dashylife-accent-${previous}`);
  return value && /^#[\da-f]{6}$/i.test(value) ? value : null;
}

function channels(color: string) {
  return [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16));
}

function luminance(values: number[]) {
  return values.reduce((result, value, index) => {
    const channel = value / 255;
    const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return result + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
}

export function usePanoramaTheme() {
  const [theme, setTheme] = useState<ColorScheme>(() => read(themeKey) === 'dark' ? 'dark' : 'light');
  const [accent, setAccent] = useState(savedAccent);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    return () => { delete document.documentElement.dataset.theme; };
  }, [theme]);

  let style: CSSProperties | undefined;
  if (accent) {
    let readable = channels(accent);
    const fillLuminance = luminance(readable);
    const surfaceLuminance = luminance(channels(palette[theme].surface));
    const contrast = () => {
      const foreground = luminance(readable);
      return (Math.max(foreground, surfaceLuminance) + 0.05) / (Math.min(foreground, surfaceLuminance) + 0.05);
    };
    const target = palette[theme].toward;
    while (contrast() < 4.5 || (theme === 'light' ? luminance(readable) > surfaceLuminance : luminance(readable) < surfaceLuminance)) {
      readable = readable.map((channel) => channel + Math.sign(target - channel));
    }
    style = {
      '--color-accent': `#${readable.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`,
      '--color-action': accent,
      '--color-action-text': fillLuminance > 0.179 ? '#000000' : '#ffffff',
    } as CSSProperties;
  }

  return {
    theme,
    accent: accent ?? defaultAccents[theme],
    customAccent: accent !== null,
    style,
    changeTheme: (value: ColorScheme) => { setTheme(value); write(themeKey, value); },
    changeAccent: (value: string) => { setAccent(value); write(accentKey, value); },
    resetAccent: () => { setAccent(null); write(accentKey, 'default'); },
  };
}
