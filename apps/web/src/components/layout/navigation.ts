import { CalendarDays, Gamepad2, LayoutDashboard, ListTodo, Settings } from 'lucide-react';
import type { AppSettings } from '@dashylife/shared';
import { dateString, type CalendarView } from '../../utils/calendarDates';

const sections = [
  { id: 'home', path: 'inicio', label: 'Visão geral', Icon: LayoutDashboard },
  { id: 'todo', path: 'tarefas', label: 'Tarefas', Icon: ListTodo },
  { id: 'routine', path: 'rotina', label: 'Rotina', Icon: CalendarDays },
  { id: 'gamelist', path: 'jogos', label: 'GameList', Icon: Gamepad2 },
  { id: 'settings', path: 'configuracoes', label: 'Configurações', Icon: Settings },
] as const;

export type MenuItem = (typeof sections)[number];
export type SectionType = MenuItem['id'];

const lastSectionStorageKey = 'dashylife:last-section';

export function sectionItem(section: SectionType) {
  return sections.find((entry) => entry.id === section);
}

function isSectionType(value: string | null): value is SectionType {
  return sections.some((entry) => entry.id === value);
}

export function rememberSection(section: SectionType) {
  try {
    window.sessionStorage.setItem(lastSectionStorageKey, section);
  } catch {
    // Navigation still works when storage is unavailable.
  }
}

function readLastSection(): SectionType | undefined {
  try {
    const section = window.sessionStorage.getItem(lastSectionStorageKey);
    return isSectionType(section) ? section : undefined;
  } catch {
    return undefined;
  }
}

export function navigationItems(settings: AppSettings | null) {
  return sections.filter(({ id }) => {
    if (id === 'todo') return settings?.todolist.enabled;
    if (id === 'routine') return settings?.routine.enabled;
    if (id === 'gamelist') return settings?.gamelist.enabled;
    return true;
  });
}

export function sectionHref(section: SectionType, date?: Date, view?: CalendarView) {
  const path = sections.find((entry) => entry.id === section)?.path;
  const query = section === 'routine' && date
    ? `?dia=${dateString(date)}${view ? `&vista=${view}` : ''}`
    : '';
  return `#${path}${query}`;
}

export function readLocation() {
  const hash = window.location.hash.slice(1);
  if (!hash) {
    return { section: readLastSection() ?? 'home', date: undefined, view: undefined, gameId: undefined };
  }

  const [path, query] = hash.split('?');
  const section = sections.find((entry) => entry.path === path)?.id ?? 'home';
  const parameters = new URLSearchParams(query);
  const day = section === 'routine' && parameters.get('dia');
  const requestedView = section === 'routine' ? parameters.get('vista') : null;
  const view: CalendarView | undefined = requestedView === 'day' || requestedView === 'week' || requestedView === 'month'
    ? requestedView
    : undefined;
  const gameId = section === 'gamelist' ? parameters.get('editar') ?? undefined : undefined;
  if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
    const date = new Date(`${day}T12:00:00`);
    if (Number.isFinite(date.getTime()) && dateString(date) === day) return { section, date, view, gameId };
  }
  return { section, date: undefined, view: undefined, gameId };
}
