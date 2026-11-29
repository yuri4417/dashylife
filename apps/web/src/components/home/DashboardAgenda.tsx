import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { RoutineCategory, Todo } from '@dashylife/shared';
import type { Collection } from '../../hooks/useCollection';
import { addDays, dateString } from '../../utils/calendarDates';
import { getCalendarEntriesForDay, type CalendarActivity } from '../routine/CalendarView';
import { requestRoutine } from '../routine/routineApi';
import { sectionHref } from '../layout/navigation';
import { ErrorState, LoadingState } from '../ui/States';

interface AgendaData {
  activities: CalendarActivity[];
  categories: RoutineCategory[];
}

export interface AgendaEvent {
  id: string;
  title: string;
  day: Date;
  date: string;
  label: string;
  color?: string;
  time?: string;
  endTime?: string;
  carriesOver: boolean;
}

const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const fullDay = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', month: 'long', day: 'numeric' });

export function useDashboardAgenda(enabled: boolean, start: string, end: string) {
  const [state, setState] = useState<{ data: AgendaData | null; error: string | null }>({ data: null, error: null });
  const [loadVersion, setLoadVersion] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let version = 0;
    const load = async () => {
      const requestVersion = ++version;
      try {
        const [activities, categories] = await Promise.all([
          requestRoutine<CalendarActivity[]>(`/activities?start=${start}&end=${end}`),
          requestRoutine<RoutineCategory[]>('/categories'),
        ]);
        if (active && requestVersion === version) setState({ data: { activities, categories }, error: null });
      } catch {
        if (active && requestVersion === version) setState((current) => ({ ...current, error: 'Não foi possível carregar a agenda.' }));
      }
    };
    void load();
    window.addEventListener('focus', load);
    return () => {
      active = false;
      window.removeEventListener('focus', load);
    };
  }, [enabled, start, end, loadVersion]);

  return {
    ...state,
    loading: !state.data && !state.error,
    reload: () => {
      setState((current) => ({ ...current, error: null }));
      setLoadVersion((version) => version + 1);
    },
  };
}

export function getAgendaEvents(day: Date, data: AgendaData, todos: Todo[]): AgendaEvent[] {
  const date = dateString(day);
  const entries = getCalendarEntriesForDay(data.activities, todos, date);
  const previousDay = dateString(addDays(day, -1));
  const overnight = getCalendarEntriesForDay(data.activities, todos, previousDay)
    .filter(({ value: { startTime, endTime } }) => startTime && endTime && endTime !== '00:00' && endTime < startTime);
  return [...entries.map((entry) => ({ entry, carriesOver: false })), ...overnight.map((entry) => ({ entry, carriesOver: true }))]
    .map(({ entry, carriesOver }) => {
      const category = entry.kind === 'activity' ? data.categories.find((item) => item.id === entry.value.categoryId) : undefined;
      const { id, title, startTime, endTime } = entry.value;
      return {
        id: `${entry.kind}-${id}-${carriesOver}${entry.kind === 'activity' ? `-${entry.value.originalDate}` : ''}`,
        title, day, date, carriesOver,
        label: entry.kind === 'todo' ? (entry.projected ? 'Tarefa recorrente' : 'Tarefa') : category?.name ?? 'Atividade',
        color: category?.color,
        time: carriesOver ? '00:00' : startTime,
        endTime: !carriesOver && startTime && endTime && endTime < startTime ? '24:00' : endTime,
      };
    })
    .sort((first, second) => (first.time ?? '24:00').localeCompare(second.time ?? '24:00'));
}

export function DashboardAgenda({ week, selected, today, agenda, todos, onSelect }: {
  week: Date[];
  selected: Date;
  today: string;
  agenda: ReturnType<typeof useDashboardAgenda>;
  todos: Collection<Todo>;
  onSelect: (date: Date) => void;
}) {
  const date = dateString(selected);
  const empty: AgendaData = { activities: [], categories: [] };
  const pendingTodos = todos.items.filter((todo) => !todo.completed);
  const weekWithEvents = week.map((day, index) => ({
    day,
    key: dateString(day),
    weekday: weekdays[index],
    events: getAgendaEvents(day, agenda.data ?? empty, pendingTodos),
  }));
  const events = weekWithEvents.find((day) => day.key === date)?.events ?? [];
  const visibleEvents = events.slice(0, 4);

  return (
    <section className="panel agenda-panel" aria-labelledby="agenda-title">
      <header className="panel-header">
        <h2 className="panel-title" id="agenda-title">Na agenda</h2>
        <a className="text-link" href={sectionHref('routine', selected)}>Ver rotina<ArrowUpRight size={15} aria-hidden="true" /></a>
      </header>
      <div className="agenda-days" role="group" aria-label="Dias da semana">
        {weekWithEvents.map(({ day, key, weekday, events: dayEvents }) => (
          <button
            className="agenda-day"
            key={key}
            type="button"
            aria-current={key === today ? 'date' : undefined}
            aria-pressed={key === date}
            aria-label={`${fullDay.format(day)}${dayEvents.length ? `, ${dayEvents.length} ${dayEvents.length === 1 ? 'compromisso' : 'compromissos'}` : ''}`}
            onClick={() => onSelect(day)}
          >
            <span>{weekday}</span><strong>{day.getDate()}</strong>
            <i className={dayEvents.length ? 'has-event' : undefined} aria-hidden="true" />
          </button>
        ))}
      </div>
      {agenda.error && <ErrorState message={agenda.error} onRetry={agenda.reload} />}
      {todos.error && <ErrorState message={todos.error} onRetry={todos.load} />}
      {(agenda.loading || todos.loading) && <LoadingState message="Carregando agenda…" />}
      {events.length > 0 ? (
        <ol className="agenda-timeline" aria-label={`Compromissos de ${fullDay.format(selected)}`}>
          {visibleEvents.map((event) => (
            <li key={event.id}>
              {event.time ? <time dateTime={`${event.date}T${event.time}`}>{event.carriesOver ? `Até ${event.endTime}` : event.time}</time> : <span>Dia inteiro</span>}
              <i className="agenda-event-line" style={event.color ? { backgroundColor: event.color } : undefined} aria-hidden="true" />
              <div><strong>{event.title}</strong><small>{event.label}</small></div>
            </li>
          ))}
        </ol>
      ) : !agenda.loading && !todos.loading && !agenda.error && !todos.error && <p className="dashboard-empty">Nenhum compromisso neste dia.</p>}
      {events.length > visibleEvents.length && <p className="dashboard-panel-note">Mostrando {visibleEvents.length} de {events.length} compromissos</p>}
    </section>
  );
}
