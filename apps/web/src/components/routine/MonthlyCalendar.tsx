import { dateString } from '../../utils/calendarDates';
import { agendaDateLabel, agendaItemKey, commitmentCount, type AgendaDay } from './CalendarAgenda';

const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const previewLimit = 2;

export function MonthlyCalendar({
  days,
  selected,
  today,
  onSelect,
}: {
  days: AgendaDay[];
  selected: Date;
  today: string;
  onSelect: (date: Date) => void;
}) {
  const selectedKey = dateString(selected);
  return (
    <div className="routine-month-calendar" aria-label="Calendário mensal">
      <div className="routine-month-weekdays" aria-hidden="true">
        {days.slice(0, 7).map(({ date }) => (
          <span key={dateString(date)}>{weekday.format(date).replace('.', '')}</span>
        ))}
      </div>
      <div className="routine-month-grid" role="group" aria-label="Dias do mês">
        {days.map(({ date, items }) => {
          const key = dateString(date);
          const inMonth = date.getMonth() === selected.getMonth();
          const shown = items.slice(0, previewLimit);
          const more = items.length - shown.length;
          const colors = [...new Set(items.map((item) => item.color))].slice(0, previewLimit);
          return (
            <button
              key={key}
              className={`routine-month-cell${inMonth ? '' : ' is-outside'}`}
              type="button"
              aria-label={`${agendaDateLabel(date)}, ${commitmentCount(items.length)}`}
              aria-current={key === today ? 'date' : undefined}
              aria-pressed={key === selectedKey}
              onClick={() => onSelect(date)}
            >
              <span className="routine-month-number">{date.getDate()}</span>
              {shown.map((item) => (
                <span
                  key={agendaItemKey(item)}
                  className="routine-month-preview"
                  style={{ borderInlineStartColor: item.color }}
                >
                  {item.entry.value.title}
                </span>
              ))}
              {more > 0 && <span className="routine-month-overflow">+{more}</span>}
              {items.length > 0 && (
                <span className="routine-month-count" aria-hidden="true">
                  {colors.map((color) => (
                    <i key={color} style={{ backgroundColor: color }} />
                  ))}
                  {items.length}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
