import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ChevronLeft, ChevronRight, Hourglass } from 'lucide-react';
import type { Todo } from '@dashylife/shared';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { DateInput } from '../ui/DateInput';
import { todoOccursOn } from '../../utils/todoSchedule';
import { addDays, dateString, visibleRange, type CalendarView as View } from '../../utils/calendarDates';
import { agendaDateLabel, AllDayAgenda, ChronologicalAgenda, clockLabel, type AgendaDay } from './CalendarAgenda';
import { MonthlyCalendar } from './MonthlyCalendar';
import { DayAgenda, WeekStrip } from './WeeklyAgenda';

export type CalendarActivity = {
  id: string;
  title: string;
  description?: string;
  categoryId?: string;
  startDate: string;
  startTime?: string;
  endTime?: string;
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly';
    interval: number;
    weekdays?: number[];
    endDate?: string;
  };
  occurrenceDate: string;
  originalDate: string;
  isException?: boolean;
};
export type CalendarEntry =
  { kind: 'todo'; value: Todo; projected: boolean } | { kind: 'activity'; value: CalendarActivity };
type Context = { entry: CalendarEntry; x: number; y: number };
type Entry = CalendarEntry;
type TimeSegment = { entry: CalendarEntry; start: number; end: number; fromPreviousDay?: boolean };
const timeMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const HOUR_HEIGHT = 60;

export function getCalendarEntriesForDay(
  activities: CalendarActivity[],
  todos: Todo[],
  date: string,
): CalendarEntry[] {
  return [
    ...todos
      .filter((todo) => todoOccursOn(todo, date))
      .map((value) => ({ kind: 'todo' as const, value, projected: value.dueDate?.slice(0, 10) !== date })),
    ...activities
      .filter((activity) => activity.occurrenceDate === date)
      .map((value) => ({ kind: 'activity' as const, value })),
  ];
}

function layoutEntries(entries: TimeSegment[]) {
  const sorted = [...entries].sort((a, b) => a.start - b.start || a.end - b.end);
  const result: Array<{ entry: Entry; start: number; end: number; lane: number; lanes: number }> = [];
  let group: typeof result = [],
    ends: number[] = [],
    groupEnd = -1;
  const finish = () => {
    const lanes = ends.length;
    group.forEach((item) => {
      item.lanes = lanes;
    });
    result.push(...group);
    group = [];
    ends = [];
  };
  for (const item of sorted) {
    if (group.length && item.start >= groupEnd) finish();
    let lane = ends.findIndex((end) => end <= item.start);
    if (lane < 0) {
      lane = ends.length;
      ends.push(item.end);
    } else ends[lane] = item.end;
    groupEnd = Math.max(groupEnd, item.end);
    group.push({ ...item, lane, lanes: 1 });
  }
  finish();
  return result;
}

export function CalendarView({
  date,
  view,
  onDateChange,
  onViewChange,
  activities,
  todos,
  categories,
  onCreate,
  onEdit,
  onDelete,
}: {
  date: Date;
  view: View;
  onDateChange: (date: Date) => void;
  onViewChange: (view: View) => void;
  activities: CalendarActivity[];
  todos: Todo[];
  categories: Array<{ id: string; name: string; color: string }>;
  onCreate: (date: string) => void;
  onEdit: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
}) {
  const [day, setDay] = useState<Date | null>(null);
  const [weekLayout, setWeekLayout] = useState<'agenda' | 'grid'>('agenda');
  const [dayLayout, setDayLayout] = useState<'agenda' | 'grid'>('agenda');
  const [context, setContext] = useState<Context | null>(null);
  const contextMenuRef = useRef<HTMLButtonElement>(null);
  const contextTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mainTimeline = useRef<HTMLDivElement>(null);
  const detailTimeline = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const scroll = (element: HTMLDivElement | null, selected: Date | null) => {
      if (!element || !selected) return;
      const today = dateString(selected) === dateString(new Date());
      element.scrollTop = Math.max(0, ((today ? new Date().getHours() : 8) - 2) * HOUR_HEIGHT);
    };
    if (view !== 'month')
      scroll(
        mainTimeline.current,
        view === 'week' &&
          dateString(new Date()) >= dateString(visibleRange(date, view)[0]) &&
          dateString(new Date()) <= dateString(visibleRange(date, view)[1])
          ? new Date()
          : date,
      );
    scroll(detailTimeline.current, day);
  }, [date, view, weekLayout, day]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!context) return;
    const close = () => setContext(null);
    const anchor = contextTriggerRef.current?.getBoundingClientRect();
    const closeOnScroll = () => {
      const position = contextTriggerRef.current?.getBoundingClientRect();
      if (!anchor || !position || anchor.left !== position.left || anchor.top !== position.top) close();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
        window.requestAnimationFrame(() => contextTriggerRef.current?.focus());
      }
    };
    window.addEventListener('click', close);
    window.addEventListener('scroll', closeOnScroll, true);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', closeOnScroll, true);
      window.removeEventListener('keydown', key);
    };
  }, [context]);
  useEffect(() => {
    if (context) contextMenuRef.current?.focus({ preventScroll: true });
  }, [context]);
  const [start, end] = visibleRange(date, view);
  const dates = Array.from(
    {
      length:
        Math.round(
          (Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
            Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
            86400000,
        ) + 1,
    },
    (_, i) => addDays(start, i),
  );
  const selectedKey = dateString(date);
  const todayKey = dateString(now);
  const currentMinute = selectedKey === todayKey ? now.getHours() * 60 + now.getMinutes() : undefined;
  const entriesFor = (d: Date): Entry[] => getCalendarEntriesForDay(activities, todos, dateString(d));
  const allDayEntriesFor = (d: Date) => entriesFor(d).filter(({ value }) => !value.startTime || !value.endTime);
  const timedEntriesFor = (d: Date): TimeSegment[] => {
    const starts = entriesFor(d).filter((e) => e.value.startTime && e.value.endTime);
    const continues = entriesFor(addDays(d, -1)).filter((e) => {
      if (!e.value.startTime || !e.value.endTime) return false;
      const start = timeMinutes(e.value.startTime),
        end = timeMinutes(e.value.endTime);
      return end > 0 && end < start;
    });
    return [
      ...starts.map((entry) => ({
        entry,
        start: timeMinutes(entry.value.startTime!),
        end:
          timeMinutes(entry.value.endTime!) < timeMinutes(entry.value.startTime!)
            ? 1440
            : timeMinutes(entry.value.endTime!),
      })),
      ...continues.map((entry) => ({
        entry,
        start: 0,
        end: timeMinutes(entry.value.endTime!),
        fromPreviousDay: true,
      })),
    ];
  };
  const colorFor = (entry: Entry) =>
    entry.kind === 'todo'
      ? 'var(--color-accent)'
      : categories.find((c) => c.id === entry.value.categoryId)?.color || 'var(--event-green, #8bbf85)';
  const isWeeklyAgenda = view === 'week' && weekLayout === 'agenda';
  const agendaItem = (entry: Entry) => ({
    entry,
    color: colorFor(entry),
    label:
      entry.kind === 'todo'
        ? entry.projected
          ? 'Ocorrência futura de tarefa'
          : entry.value.completed
            ? 'Tarefa concluída'
            : 'Tarefa'
        : categories.find((category) => category.id === entry.value.categoryId)?.name || 'Atividade',
  });
  const agendaFor = (day: Date): AgendaDay => ({
    date: day,
    items: [
      ...allDayEntriesFor(day).map((entry) => ({ ...agendaItem(entry), time: 'Dia inteiro' })),
      ...timedEntriesFor(day)
        .sort((first, second) => first.start - second.start || first.end - second.end)
        .map(({ entry, start, end, fromPreviousDay }) => ({
          ...agendaItem(entry),
          time: `${clockLabel(start)}–${clockLabel(end)}`,
          timing: { start, end },
          continuation: fromPreviousDay
            ? 'Continuação do dia anterior'
            : end === 1440
              ? 'Termina no dia seguinte'
              : undefined,
        })),
    ],
  });
  const lastOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const monthLength =
    Math.ceil((new Date(date.getFullYear(), date.getMonth(), 1).getDay() + lastOfMonth.getDate()) / 7) * 7;
  const agendaDates = view === 'month' ? dates.slice(0, monthLength) : dates;
  const agendaDays = view === 'week' && !isWeeklyAgenda ? [] : agendaDates.map(agendaFor);
  const agendaDay = agendaDays.find(({ date: day }) => dateString(day) === selectedKey);
  const menu = (event: MouseEvent<HTMLButtonElement>, entry: Entry) => {
    event.preventDefault();
    event.stopPropagation();
    contextTriggerRef.current = event.currentTarget;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.type === 'contextmenu' ? event.clientX : rect.left;
    const y = event.type === 'contextmenu' ? event.clientY : rect.bottom;
    setContext({
      entry,
      x: Math.max(8, Math.min(x, window.innerWidth - 190)),
      y: Math.max(8, Math.min(y, window.innerHeight - (entry.kind === 'todo' && entry.projected ? 180 : 115))),
    });
  };
  const contextMenu = context && (
    <div
      className="routine-context"
      role="menu"
      aria-label="Opções do evento"
      style={{ left: context.x, top: context.y }}
      onClick={(e) => e.stopPropagation()}
      onKeyDownCapture={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          setContext(null);
          window.requestAnimationFrame(() => contextTriggerRef.current?.focus());
        }
      }}
    >
      {context.entry.kind === 'todo' && context.entry.projected && (
        <p className="routine-context-note">
          Ocorrência futura. Alterar ou excluir afeta a tarefa pendente e suas próximas ocorrências.
        </p>
      )}
      <button
        ref={contextMenuRef}
        role="menuitem"
        onClick={() => {
          onEdit(context.entry);
          setContext(null);
        }}
      >
        Alterar
      </button>
      <button
        role="menuitem"
        className="is-danger"
        onClick={() => {
          onDelete(context.entry);
          setContext(null);
        }}
      >
        Excluir
      </button>
    </div>
  );
  const eventButton = (entry: Entry, style?: CSSProperties, keySuffix = '', time?: string) => {
    const color = colorFor(entry);
    return (
      <button
        key={`${entry.kind}-${entry.value.id}-${entry.kind === 'activity' ? entry.value.originalDate : ''}${keySuffix}`}
        type="button"
        title={`${entry.kind === 'todo' ? 'Tarefa' : 'Atividade'}: ${entry.value.title}${entry.kind === 'todo' && entry.projected ? ' (ocorrência futura)' : ''}`}
        aria-label={`${entry.kind === 'todo' ? 'Tarefa' : 'Atividade'}: ${entry.value.title}${entry.kind === 'todo' && entry.projected ? ', ocorrência futura' : ''}${time ? `, ${time}` : ''}. Abrir opções`}
        className="routine-event"
        style={{
          ...style,
          borderLeftColor: color,
          background: `color-mix(in srgb, ${color} 23%, var(--color-surface))`,
        }}
        onClick={(e) => menu(e, entry)}
        onContextMenu={(e) => menu(e, entry)}
      >
        {entry.value.title}
      </button>
    );
  };
  const timeline = (days: Date[], detailed = false) => (
    <div
      ref={detailed ? detailTimeline : mainTimeline}
      className={`routine-timeline-scroll ${detailed ? 'is-detail' : ''}`}
    >
      <div className="routine-timeline" style={{ '--routine-days': days.length } as CSSProperties}>
        <div className="routine-time-head">Dia inteiro</div>
        {days.map((d) => (
          <div className="routine-all-day" key={dateString(d)} onClick={() => onCreate(dateString(d))}>
            {allDayEntriesFor(d).map((e) => eventButton(e))}
          </div>
        ))}
        <div className="routine-time-labels">
          {Array.from({ length: 24 }, (_, i) => (
            <div key={i} style={{ height: HOUR_HEIGHT }}>
              {String(i).padStart(2, '0')}:00
            </div>
          ))}
        </div>
        {days.map((d) => {
          const key = dateString(d);
          const entries = timedEntriesFor(d);
          return (
            <div
              key={key}
              className="routine-time-column"
              onClick={() => onCreate(key)}
              style={{ height: HOUR_HEIGHT * 24 }}
            >
              {Array.from({ length: 24 }, (_, i) => (
                <div className="routine-hour" style={{ top: i * HOUR_HEIGHT }} key={i} />
              ))}
              {layoutEntries(entries).map(({ entry, start: from, end: to, lane, lanes }) =>
                eventButton(
                  entry,
                  {
                    position: 'absolute',
                    top: from,
                    height: Math.max(18, to - from),
                    left: `calc(${(lane * 100) / lanes}% + 2px)`,
                    width: `calc(${100 / lanes}% - 4px)`,
                  },
                  `-${from}-${to}`,
                ),
              )}
              {key === dateString(now) && (
                <div
                  className="routine-now-line"
                  style={{ top: now.getHours() * HOUR_HEIGHT + now.getMinutes() }}
                  aria-label={`Horário atual: ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}
                >
                  <span>
                    <Hourglass size={12} />
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
  const dailyGrid = (agenda: AgendaDay) => {
    const events = agenda.items.flatMap(({ entry, timing }) => (timing ? [{ entry, ...timing }] : []));
    const from = Math.floor(Math.min(...events.map((event) => event.start), currentMinute ?? Infinity) / 60);
    const to = Math.ceil(Math.max(...events.map((event) => event.end), currentMinute ?? 0) / 60);
    const pixels = (minutes: number) => (minutes - from * 60) * 0.8;
    const hours = events.length ? Array.from({ length: to - from + 1 }, (_, index) => index + from) : [];
    return (
      <>
        <AllDayAgenda items={agenda.items} onEvent={menu} />
        {events.length === 0 ? (
          <p className="routine-agenda-empty">Nenhum compromisso com horário neste dia.</p>
        ) : (
          <div className="routine-daily-grid" role="group" aria-label="Compromissos por horário">
            <div className="routine-daily-grid-axis" aria-hidden="true">
              {hours.map((hour) => (
                <span key={hour} style={{ top: pixels(hour * 60) }}>
                  {clockLabel(hour * 60)}
                </span>
              ))}
            </div>
            <div
              className="routine-daily-grid-slots"
              style={{ height: pixels(to * 60) }}
              onClick={() => onCreate(selectedKey)}
            >
              {hours.map((hour) => (
                <i key={hour} className="routine-hour" style={{ top: pixels(hour * 60) }} aria-hidden="true" />
              ))}
              {layoutEntries(events).map(({ entry, start, end, lane, lanes }) =>
                eventButton(
                  entry,
                  {
                    position: 'absolute',
                    top: pixels(start),
                    height: pixels(end) - pixels(start),
                    left: `calc(${(lane * 100) / lanes}% + 2px)`,
                    width: `calc(${100 / lanes}% - 4px)`,
                  },
                  `-${start}-${end}`,
                  `${clockLabel(start)}–${clockLabel(end)}`,
                ),
              )}
              {currentMinute !== undefined && (
                <div className="routine-daily-grid-now" style={{ top: pixels(currentMinute) }}>
                  <span>Agora {clockLabel(currentMinute)}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </>
    );
  };
  const periodLabel =
    view === 'month'
      ? date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
      : view === 'day'
        ? agendaDateLabel(date)
        : `${start.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const move = (direction: number) => {
    if (view !== 'month') {
      onDateChange(addDays(date, direction * (view === 'week' ? 7 : 1)));
      return;
    }
    const month = new Date(date.getFullYear(), date.getMonth() + direction, 1);
    const last = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    month.setDate(Math.min(date.getDate(), last));
    onDateChange(month);
  };
  return (
    <>
      <div className="panel routine-calendar-card" data-calendar-view={view}>
        <div className="routine-toolbar">
          <div className="routine-period">
            <Button variant="secondary" aria-label="Período anterior" onClick={() => move(-1)}>
              <ChevronLeft size={16} />
            </Button>
            <Button variant="secondary" onClick={() => onDateChange(new Date())}>
              Hoje
            </Button>
            <Button variant="secondary" aria-label="Próximo período" onClick={() => move(1)}>
              <ChevronRight size={16} />
            </Button>
            <h2>{periodLabel}</h2>
            <div className="routine-jump">
              <DateInput
                label="Ir para data"
                value={dateString(date)}
                allowClear={false}
                onChange={(value) => {
                  const [year, month, day] = value.split('-').map(Number);
                  onDateChange(new Date(year, month - 1, day));
                }}
              />
            </div>
          </div>
          <div className="routine-view-switch" role="group" aria-label="Visualização do calendário">
            {(
              [
                ['day', 'Diária'],
                ['week', 'Semanal'],
                ['month', 'Mensal'],
              ] as const
            ).map(([value, label]) => (
              <button type="button" key={value} aria-pressed={view === value} onClick={() => onViewChange(value)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {view === 'week' && (
          <div className="routine-week-tools" role="group" aria-label="Formato da semana">
            <button type="button" aria-pressed={weekLayout === 'agenda'} onClick={() => setWeekLayout('agenda')}>
              Agenda
            </button>
            <button type="button" aria-pressed={weekLayout === 'grid'} onClick={() => setWeekLayout('grid')}>
              Grade horária
            </button>
          </div>
        )}
        {view === 'day' && agendaDay && (
          <>
            <div className="routine-week-tools routine-daily-tools" role="group" aria-label="Formato do dia">
              <button type="button" aria-pressed={dayLayout === 'agenda'} onClick={() => setDayLayout('agenda')}>
                Agenda
              </button>
              <button type="button" aria-pressed={dayLayout === 'grid'} onClick={() => setDayLayout('grid')}>
                Grade horária
              </button>
            </div>
            {dayLayout === 'agenda' ? (
              <ChronologicalAgenda items={agendaDay.items} currentMinute={currentMinute} onEvent={menu} />
            ) : (
              dailyGrid(agendaDay)
            )}
          </>
        )}
        {view === 'month' && (
          <MonthlyCalendar days={agendaDays} selected={date} today={todayKey} onSelect={onDateChange} />
        )}
        {isWeeklyAgenda && (
          <WeekStrip days={agendaDays} selected={selectedKey} today={todayKey} onSelect={onDateChange} />
        )}
        {view === 'week' && weekLayout === 'grid' && (
          <>
            <p className="routine-swipe-hint">Deslize para ver os outros dias</p>
            <div className="routine-calendar-scroll">
              <div className="routine-calendar-inner">
                <div className="routine-day-headings" style={{ '--routine-days': dates.length } as CSSProperties}>
                  <div className="routine-heading-spacer" />
                  {dates.map((d) => (
                    <div key={dateString(d)}>
                      <span>{d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
                      <button
                        type="button"
                        className={dateString(d) === todayKey ? 'is-today' : ''}
                        aria-label={`Ver dia ${d.toLocaleDateString('pt-BR')}`}
                        onClick={() => setDay(d)}
                      >
                        {d.getDate()}
                      </button>
                    </div>
                  ))}
                </div>
                {timeline(dates)}
              </div>
            </div>
          </>
        )}
      </div>
      {agendaDay && (view === 'month' || isWeeklyAgenda) && (
        <DayAgenda
          day={agendaDay}
          chronological={view === 'month'}
          onOpenDay={() => {
            if (view === 'month') setDayLayout('agenda');
            onViewChange('day');
          }}
          onEvent={menu}
        />
      )}
      {day && (
        <Modal
          title={day.toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
          maxWidth="max-w-3xl"
          onClose={() => {
            setDay(null);
            setContext(null);
          }}
        >
          <p className="text-xs text-tertiary">
            Clique em um espaço livre para criar uma atividade. Clique em um evento para ver as opções.
          </p>
          {timeline([day], true)}
          {contextMenu}
        </Modal>
      )}
      {!day && contextMenu}
    </>
  );
}
