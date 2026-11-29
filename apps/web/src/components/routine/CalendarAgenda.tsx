import { Fragment, type MouseEvent } from 'react';
import { Ellipsis } from 'lucide-react';
import type { CalendarEntry } from './CalendarView';

export interface AgendaItem {
  entry: CalendarEntry;
  label: string;
  color: string;
  time: string;
  timing?: { start: number; end: number };
  continuation?: string;
}

export interface AgendaDay {
  date: Date;
  items: AgendaItem[];
}

export type OpenAgendaEvent = (event: MouseEvent<HTMLButtonElement>, entry: CalendarEntry) => void;

const fullDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
export const agendaDateLabel = (date: Date) => fullDate.format(date);
export const commitmentCount = (count: number) => `${count} ${count === 1 ? 'compromisso' : 'compromissos'}`;
export const agendaItemKey = ({ entry, time }: AgendaItem) =>
  `${entry.kind}-${entry.value.id}-${entry.kind === 'activity' ? entry.value.originalDate : ''}-${time}`;

export function clockLabel(minutes: number) {
  const hours = String(Math.floor(minutes / 60) % 24).padStart(2, '0');
  return `${hours}:${String(minutes % 60).padStart(2, '0')}`;
}

function AgendaRow({
  item,
  hideTime,
  inProgress,
  onEvent,
}: {
  item: AgendaItem;
  hideTime?: boolean;
  inProgress?: boolean;
  onEvent: OpenAgendaEvent;
}) {
  const { entry, label, color, time, continuation } = item;
  return (
    <li>
      <button
        className="routine-agenda-event"
        type="button"
        aria-haspopup="menu"
        onClick={(event) => onEvent(event, entry)}
        onContextMenu={(event) => onEvent(event, entry)}
      >
        {!hideTime && <span className="routine-agenda-time">{time}</span>}
        <span className="routine-agenda-marker" style={{ backgroundColor: color }} aria-hidden="true" />
        <span className="routine-agenda-entry">
          <strong>{entry.value.title}</strong>
          <small>{label}</small>
          {continuation && <small>{continuation}</small>}
          {inProgress && <small className="routine-agenda-in-progress">Em andamento</small>}
        </span>
        <Ellipsis size={19} className="routine-agenda-more" aria-hidden="true" />
      </button>
    </li>
  );
}

export function FlatAgenda({ items, onEvent }: { items: AgendaItem[]; onEvent: OpenAgendaEvent }) {
  if (!items.length) return <p className="routine-agenda-empty">Nenhum compromisso neste dia.</p>;
  return (
    <ol className="routine-agenda-list">
      {items.map((item) => (
        <AgendaRow key={agendaItemKey(item)} item={item} onEvent={onEvent} />
      ))}
    </ol>
  );
}

export function AllDayAgenda({ items, onEvent }: { items: AgendaItem[]; onEvent: OpenAgendaEvent }) {
  const allDay = items.filter((item) => !item.timing);
  if (!allDay.length) return null;
  return (
    <section className="routine-agenda-all-day" aria-label="Dia inteiro">
      <h3>Dia inteiro</h3>
      <ul className="routine-agenda-list">
        {allDay.map((item) => (
          <AgendaRow key={agendaItemKey(item)} item={item} hideTime onEvent={onEvent} />
        ))}
      </ul>
    </section>
  );
}

export function ChronologicalAgenda({
  items,
  currentMinute,
  onEvent,
}: {
  items: AgendaItem[];
  currentMinute?: number;
  onEvent: OpenAgendaEvent;
}) {
  if (!items.length) return <p className="routine-agenda-empty">Nenhum compromisso neste dia.</p>;

  const timed = items.flatMap((item) => (item.timing ? [{ item, ...item.timing }] : []));
  const next = currentMinute === undefined ? -1 : timed.findIndex(({ start }) => start > currentMinute);
  const now =
    currentMinute === undefined ? null : (
      <li className="routine-agenda-now">
        <span>Agora {clockLabel(currentMinute)}</span>
        <i aria-hidden="true" />
      </li>
    );

  return (
    <div className="routine-chronological-agenda">
      <AllDayAgenda items={items} onEvent={onEvent} />
      {(timed.length > 0 || now) && (
        <ol className="routine-agenda-list" aria-label="Compromissos com horário">
          {timed.map(({ item, start, end }, index) => (
            <Fragment key={agendaItemKey(item)}>
              {index === next && now}
              <AgendaRow
                item={item}
                inProgress={currentMinute !== undefined && start <= currentMinute && currentMinute < end}
                onEvent={onEvent}
              />
            </Fragment>
          ))}
          {next < 0 && now}
        </ol>
      )}
    </div>
  );
}
