import { ChevronRight } from 'lucide-react';
import { dateString } from '../../utils/calendarDates';
import { Button } from '../ui/Button';
import {
  agendaDateLabel,
  commitmentCount,
  ChronologicalAgenda,
  FlatAgenda,
  type AgendaDay,
  type OpenAgendaEvent,
} from './CalendarAgenda';

const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });

export function WeekStrip({
  days,
  selected,
  today,
  onSelect,
}: {
  days: AgendaDay[];
  selected: string;
  today: string;
  onSelect: (date: Date) => void;
}) {
  return (
    <div className="routine-week-strip" role="group" aria-label="Dias da semana">
      {days.map(({ date, items }) => {
        const key = dateString(date);
        return (
          <button
            className="routine-week-day"
            type="button"
            key={key}
            aria-label={`${agendaDateLabel(date)}, ${commitmentCount(items.length)}`}
            aria-current={key === today ? 'date' : undefined}
            aria-pressed={key === selected}
            onClick={() => onSelect(date)}
          >
            <span>{weekday.format(date).replace('.', '')}</span>
            <strong>{date.getDate()}</strong>
            <i className={items.length > 0 ? 'has-events' : undefined} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

export function DayAgenda({
  day,
  onOpenDay,
  onEvent,
  chronological = false,
}: {
  day: AgendaDay;
  onOpenDay: () => void;
  onEvent: OpenAgendaEvent;
  chronological?: boolean;
}) {
  return (
    <section className="panel routine-day-agenda" aria-labelledby="routine-agenda-title">
      <header className="panel-header">
        <div>
          <h2 id="routine-agenda-title" className="panel-title">
            {agendaDateLabel(day.date)}
          </h2>
          {day.items.length > 0 && <p className="routine-agenda-count">{commitmentCount(day.items.length)}</p>}
        </div>
        <Button variant="secondary" onClick={onOpenDay}>
          Ver dia
          <ChevronRight size={16} aria-hidden="true" />
        </Button>
      </header>
      {chronological ? (
        <ChronologicalAgenda items={day.items} onEvent={onEvent} />
      ) : (
        <FlatAgenda items={day.items} onEvent={onEvent} />
      )}
    </section>
  );
}
