import { useRef, useState } from 'react';
import { ArrowUpRight, CalendarDays, Check, Flag, Plus } from 'lucide-react';
import type { AppSettings, Game, Todo } from '@dashylife/shared';
import type { Collection } from '../../hooks/useCollection';
import { useTodos } from '../../hooks/useTodos';
import { addDays, dateString, visibleRange } from '../../utils/calendarDates';
import { getGameInitials, getStatusLabel } from '../../utils/gameUtils';
import { sectionHref } from '../layout/navigation';
import { TodoModal } from '../todo/TodoModal';
import { Button } from '../ui/Button';
import { ErrorState, LoadingState } from '../ui/States';
import { DashboardAgenda, getAgendaEvents, useDashboardAgenda, type AgendaEvent } from './DashboardAgenda';
import './dashboard.css';

interface DashboardProps {
  settings: AppSettings | null;
  settingsError: string | null;
  loadSettings: () => Promise<void>;
  todos: Collection<Todo>;
  games: Collection<Game>;
}

const longDay = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', month: 'long', day: 'numeric' });
const shortDay = new Intl.DateTimeFormat('pt-BR', { month: 'short', day: 'numeric' });

function FeaturedPlan({ priority, next, pending, enabled, hasTodayTasks, onComplete }: {
  priority?: Todo;
  next?: AgendaEvent;
  pending: boolean;
  enabled: boolean;
  hasTodayTasks: boolean;
  onComplete: (id: string) => void;
}) {
  return (
    <section className="today-feature" aria-labelledby="feature-title">
      <div className="feature-content">
        <p className="feature-label">{priority ? <Flag size={17} aria-hidden="true" /> : <CalendarDays size={17} aria-hidden="true" />}
          {priority ? 'Tarefa em destaque' : next ? 'Próximo compromisso' : 'Planejamento do dia'}
        </p>
        <h2 id="feature-title">{priority?.title ?? next?.title ?? (hasTodayTasks ? 'Tarefas de hoje concluídas' : 'Seu dia está livre')}</h2>
        {priority ? (
          <button className="feature-action" type="button" disabled={pending} onClick={() => onComplete(priority.id)}>
            <Check size={18} aria-hidden="true" />{pending ? 'Concluindo…' : 'Concluir tarefa'}
          </button>
        ) : next ? (
          <>
            <p className="feature-detail">{shortDay.format(next.day)}{next.time ? `, às ${next.time}` : ' (dia inteiro)'}</p>
            <a className="feature-action" href={sectionHref('routine', next.day)}>Ver rotina<ArrowUpRight size={16} aria-hidden="true" /></a>
          </>
        ) : (
          <a className="feature-action" href={sectionHref(enabled ? 'todo' : 'settings')}>{enabled ? 'Ver tarefas' : 'Ver configurações'}<ArrowUpRight size={16} aria-hidden="true" /></a>
        )}
      </div>
      <div className="feature-art" aria-hidden="true" />
    </section>
  );
}

function TodayTasks({ tasks, completed, otherPending, completing, onComplete }: { tasks: Todo[]; completed: number; otherPending: number; completing: string | null; onComplete: (id: string) => void }) {
  const shown = tasks.slice(0, 4);
  return (
    <section className="panel today-panel" aria-labelledby="today-title">
      <header className="panel-header">
        <h2 className="panel-title" id="today-title">Tarefas de hoje</h2>
        <a className="text-link" href={sectionHref('todo')}>Ver tarefas<ArrowUpRight size={15} aria-hidden="true" /></a>
      </header>
      {tasks.length ? (
        <>
          <div className="today-progress">
            <label htmlFor="day-progress"><strong>{completed} de {tasks.length}</strong> concluídas</label>
            <progress id="day-progress" max={tasks.length} value={completed} />
          </div>
          <ul className="today-task-list">
            {shown.map((task) => (
              <li key={task.id}>
                <label className={task.completed ? 'is-complete' : undefined}>
                  <input type="checkbox" checked={task.completed} disabled={task.completed || completing !== null} onChange={() => onComplete(task.id)} />
                  <span>{task.title}</span>
                </label>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="dashboard-empty">Nenhuma tarefa com prazo para hoje.</p>}
      {otherPending > 0 && <p className="dashboard-panel-note">{otherPending} {otherPending === 1 ? 'pendência' : 'pendências'} fora de hoje</p>}
    </section>
  );
}

function LibraryPreview({ games }: { games: Game[] }) {
  const featured = [...games]
    .sort((first, second) => Number(second.status === 'jogando') - Number(first.status === 'jogando'))
    .slice(0, 3);

  return (
    <section className="library-preview" aria-labelledby="library-title">
      <header className="panel-header">
        <div className="library-preview-heading">
          <h2 className="panel-title" id="library-title">Sua biblioteca</h2>
          <span>{games.length} {games.length === 1 ? 'jogo' : 'jogos'}</span>
        </div>
        <a className="text-link" href={sectionHref('gamelist')}>Ver GameList<ArrowUpRight size={15} aria-hidden="true" /></a>
      </header>
      {featured.length ? (
        <ul className="library-preview-grid">
          {featured.map((game) => (
            <li key={game.id}>
              <a className="library-preview-tile" href={`${sectionHref('gamelist')}?editar=${encodeURIComponent(game.id)}`}>
                <span className="library-preview-mark" data-game-status={game.status} aria-hidden="true">{getGameInitials(game.title)}</span>
                <span className="library-preview-detail">
                  <strong>{game.title}</strong>
                  <small>{game.platform}</small>
                  <span className="library-preview-status" data-game-status={game.status}>{getStatusLabel(game.status)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : <p className="dashboard-empty">Nenhum jogo na biblioteca.</p>}
    </section>
  );
}

export function Dashboard({ settings, settingsError, loadSettings, todos, games }: DashboardProps) {
  const today = new Date();
  const todayLabel = longDay.format(today);
  const todayKey = dateString(today);
  const [weekStart, weekEnd] = visibleRange(today, 'week');
  const week = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const [chosenDay, setChosenDay] = useState<Date>();
  const selected = week.find((day) => chosenDay && dateString(day) === dateString(chosenDay)) ?? today;
  const agenda = useDashboardAgenda(settings?.routine.enabled === true, dateString(addDays(weekStart, -1)), dateString(addDays(weekEnd, 7)));
  const [completing, setCompleting] = useState<string | null>(null);
  const pendingRequest = useRef(false);
  const [completionMessage, setCompletionMessage] = useState('');
  const taskActions = useTodos(todos);
  const enabled = settings?.todolist.enabled === true;
  const tasksToday = todos.items.filter((todo) => todo.dueDate?.slice(0, 10) === todayKey).sort((a, b) =>
    Number(a.completed) - Number(b.completed) || (a.startTime ?? '24:00').localeCompare(b.startTime ?? '24:00'));
  const priority = enabled ? tasksToday.find((task) => !task.completed) : undefined;
  const completed = tasksToday.filter((task) => task.completed).length;
  const otherPending = todos.items.filter((todo) => !todo.completed && todo.dueDate?.slice(0, 10) !== todayKey).length;

  const agendaData = agenda.data;
  const upcoming = settings?.routine.enabled && agendaData
    ? Array.from({ length: 8 }, (_, index) => addDays(today, index))
      .flatMap((day) => getAgendaEvents(day, agendaData, todos.items.filter((todo) => !todo.completed)))
      .find((event) => {
        if (event.date !== todayKey || !event.time) return true;
        const current = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`;
        return (event.endTime ?? event.time) >= current;
      })
    : undefined;

  const complete = async (id: string) => {
    if (pendingRequest.current) return;
    pendingRequest.current = true;
    setCompleting(id);
    setCompletionMessage('');
    try {
      const result = await taskActions.completeTodo(id);
      if (result) {
        const nextDate = result.next?.dueDate?.slice(0, 10);
        setCompletionMessage(nextDate ? `Tarefa concluída. Próxima ocorrência em ${shortDay.format(new Date(`${nextDate}T12:00:00`))}.` : 'Tarefa concluída.');
      }
    } finally {
      pendingRequest.current = false;
      setCompleting(null);
    }
  };

  const canFeature = settings && (enabled || settings.routine.enabled);
  const featureLoading = enabled && todos.loading || !priority && settings?.routine.enabled && agenda.loading;
  const featureError = enabled && todos.error && !priority || settings?.routine.enabled && agenda.error && !priority && !upcoming;
  const retryFeature = () => {
    if (enabled && todos.error) void todos.load();
    if (settings?.routine.enabled && agenda.error) agenda.reload();
  };

  return (
    <div className="dashboard">
      <header className="page-heading">
        <div><h1>Seu dia, à vista.</h1><p>{todayLabel[0].toLocaleUpperCase('pt-BR') + todayLabel.slice(1)}</p></div>
        {enabled && <Button onClick={() => taskActions.openCreateModal(todayKey)}><Plus size={18} aria-hidden="true" />Nova tarefa</Button>}
      </header>
      {settingsError && <ErrorState message={settingsError} onRetry={loadSettings} />}
      {!settings && !settingsError && <LoadingState message="Carregando seu espaço…" />}
      {canFeature && !featureLoading && !featureError && (
        <FeaturedPlan priority={priority} next={upcoming} pending={completing !== null} onComplete={complete} enabled={enabled} hasTodayTasks={tasksToday.length > 0} />
      )}
      {taskActions.mutationError && <p className="dashboard-feedback error" role="alert">{taskActions.mutationError}</p>}
      <p className={completionMessage ? 'dashboard-feedback' : 'sr-only'} role="status">{completionMessage}</p>
      {settings && !enabled && !settings.routine.enabled && !settings.gamelist.enabled && (
        <section className="panel panel-empty" aria-label="Módulos">
          <p>Nenhum módulo ativo.</p><a className="text-link" href={sectionHref('settings')}>Abrir configurações<ArrowUpRight size={15} aria-hidden="true" /></a>
        </section>
      )}
      <div className="dashboard-panels">
        {enabled && (todos.loading
          ? <section className="panel"><LoadingState message="Carregando tarefas…" /></section>
          : todos.error && !todos.items.length
            ? <section className="panel"><ErrorState message={todos.error} onRetry={todos.load} /></section>
            : <TodayTasks tasks={tasksToday} completed={completed} otherPending={otherPending} completing={completing} onComplete={complete} />)}
        {settings?.routine.enabled && <DashboardAgenda week={week} selected={selected} today={todayKey} agenda={agenda} todos={todos} onSelect={setChosenDay} />}
      </div>
      {featureError && enabled && todos.error && todos.items.length > 0 && <ErrorState message={todos.error} onRetry={retryFeature} />}
      {settings?.gamelist.enabled && (games.loading
        ? <LoadingState message="Carregando biblioteca…" />
        : games.error && !games.items.length
          ? <ErrorState message={games.error} onRetry={games.load} />
          : <LibraryPreview games={games.items} />)}
      {taskActions.modalOpen && (
        <TodoModal
          isEditing={taskActions.isEditing}
          formData={taskActions.formData}
          modalError={taskActions.modalError}
          saving={taskActions.saving}
          errorField={taskActions.errorField}
          onClose={taskActions.closeModal}
          onUpdateForm={taskActions.updateForm}
          onToggleRepetition={taskActions.setRepetitionEnabled}
          onWeekdaysChange={taskActions.setRepetitionWeekdays}
          onSave={() => void taskActions.saveTodo()}
        />
      )}
    </div>
  );
}
