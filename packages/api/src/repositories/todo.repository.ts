import type { CreateTodoInput, Repetition, Todo, TodoCompletionResult, UpdateTodoInput } from '@dashylife/shared';
import {
  getAllTodos,
  getTodoById,
  createTodo as dbCreateTodo,
  updateTodo as dbUpdateTodo,
  deleteTodo as dbDeleteTodo,
  db,
} from '../db.js';
import { ApiError, validateTimeRange } from '../validation.js';
import { notifyTodoChange } from '../todoUpdates.js';

const MINUTES_PER_DAY = 24 * 60;
const HOUR_MS = 60 * 60 * 1000;
const initialDateError = 'Informe uma data inicial válida para a tarefa recorrente.';

function calendarDay(value: string | null | undefined): Date | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:[T ](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i.test(value)) {
    return undefined;
  }
  const day = value.slice(0, 10);
  const date = new Date(`${day}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day || !Number.isFinite(Date.parse(asTimestamp(value)))) {
    return undefined;
  }
  return date;
}

function asTimestamp(value: string): string {
  if (value.length === 10) return `${value}T00:00:00.000Z`;
  const timestamp = value.replace(' ', 'T');
  return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp) ? timestamp : `${timestamp}Z`;
}

function nextDate(date: Date): string {
  if (!Number.isFinite(date.getTime())) throw new ApiError(400, 'O intervalo da repetição excede as datas suportadas.');
  const iso = date.toISOString();
  if (iso.length !== 24) throw new ApiError(400, 'O intervalo da repetição excede as datas suportadas.');
  return iso;
}

function timeInMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatTime(minutes: number): string {
  const hour = Math.floor(minutes / 60) % 24;
  return `${String(hour).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function nextSchedule({ dueDate, startTime, endTime }: Todo, repetition: Repetition): Pick<Todo, 'dueDate' | 'startTime' | 'endTime'> {
  const day = calendarDay(dueDate);
  if (!day || !dueDate) throw new ApiError(400, initialDateError);
  const { type, interval } = repetition;

  if (type === 'hours') {
    if (!startTime || !endTime) {
      return { dueDate: nextDate(new Date(Date.parse(asTimestamp(dueDate)) + interval * HOUR_MS)) };
    }
    const start = timeInMinutes(startTime);
    const duration = (timeInMinutes(endTime) - start + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    const nextStart = start + interval * 60;
    day.setUTCDate(day.getUTCDate() + Math.floor(nextStart / MINUTES_PER_DAY));
    return {
      dueDate: nextDate(day),
      startTime: formatTime(nextStart),
      endTime: formatTime(nextStart + duration),
    };
  }

  let days = type === 'days' ? interval : interval * 7;
  if (type === 'weeks' && repetition.weekdays?.length) {
    const today = day.getUTCDay();
    const weekdays = [...repetition.weekdays].sort((a, b) => a - b);
    const later = weekdays.find(weekday => weekday > today);
    days = later === undefined ? days - today + weekdays[0] : later - today;
  }
  day.setUTCDate(day.getUTCDate() + days);
  const date = nextDate(day);
  return { dueDate: dueDate.length === 10 ? date : date.slice(0, 10) + dueDate.slice(10), startTime, endTime };
}

function validateRepetition(value: Repetition | null | undefined): void {
  if (value === undefined || value === null) return;
  if (typeof value !== 'object' || !['hours', 'days', 'weeks'].includes(value.type) || !Number.isSafeInteger(value.interval) || value.interval < 1) {
    throw new ApiError(400, 'Informe uma repetição e um intervalo válidos.');
  }
  if (value.weekdays !== undefined && (value.type !== 'weeks' || !Array.isArray(value.weekdays) || value.weekdays.length === 0 || value.weekdays.length > 7 || !value.weekdays.every(day => Number.isInteger(day) && day >= 0 && day <= 6) || new Set(value.weekdays).size !== value.weekdays.length)) {
    throw new ApiError(400, 'Selecione dias da semana válidos e sem duplicação para a repetição semanal.');
  }
}

function validateInitialDate(repetition: Repetition | null | undefined, dueDate: string | null | undefined): void {
  if (repetition && !calendarDay(dueDate)) throw new ApiError(400, initialDateError);
}

function validateScheduleTimes(
  dueDate: string | null | undefined, startTime: string | null | undefined, endTime: string | null | undefined,
): void {
  validateTimeRange(startTime, endTime);
  if ((startTime || endTime) && !calendarDay(dueDate)) {
    throw new ApiError(400, 'Informe uma data válida para a tarefa com horário ou remova os dois horários.');
  }
}

type TodoUpdate = Omit<UpdateTodoInput, 'id'>;

const hasAdvanced = db.prepare('SELECT 1 FROM todo_recurrence_advances WHERE todo_id = ?');
const markAdvanced = db.prepare('INSERT INTO todo_recurrence_advances (todo_id) VALUES (?)');

const updateTodo = db.transaction((id: string, input: TodoUpdate): Todo | TodoCompletionResult | undefined => {
  const current = getTodoById(id);
  if (!current) return undefined;

  const repetition = input.repetition === undefined ? current.repetition : input.repetition;
  const dueDate = input.dueDate === undefined ? current.dueDate : input.dueDate;
  const completing = input.completed === true && !current.completed;
  if (input.dueDate !== undefined || input.startTime !== undefined || input.endTime !== undefined || (completing && repetition)) {
    const startTime = input.startTime === undefined ? current.startTime : input.startTime;
    const endTime = input.endTime === undefined ? current.endTime : input.endTime;
    validateScheduleTimes(dueDate, startTime, endTime);
  }
  if (input.repetition !== undefined || input.dueDate !== undefined || completing) {
    validateRepetition(repetition);
    validateInitialDate(repetition, dueDate);
  }
  if (input.completed === undefined) return dbUpdateTodo(id, input);

  const { completed, ...changes } = input;
  const hasChanges = Object.values(changes).some(value => value !== undefined);
  const updated = current.completed === completed && !hasChanges ? current : dbUpdateTodo(id, input);
  if (!updated || (!current.repetition && !updated.repetition)) return updated;
  if (!completing || !updated.repetition || hasAdvanced.get(id)) return { updated };

  const now = new Date().toISOString();
  const next = dbCreateTodo({
    title: updated.title,
    description: updated.description,
    completed: false,
    ...nextSchedule(updated, updated.repetition),
    repetition: updated.repetition,
    createdAt: now,
    updatedAt: now,
  });
  markAdvanced.run(id);
  return { updated, next };
});

export class TodoRepository {
  findAll(): Todo[] {
    return getAllTodos();
  }

  create(input: CreateTodoInput): Todo {
    validateScheduleTimes(input.dueDate, input.startTime, input.endTime);
    validateRepetition(input.repetition);
    validateInitialDate(input.repetition, input.dueDate);
    const now = new Date().toISOString();
    const todo: Omit<Todo, 'id'> = {
      title: input.title,
      description: input.description,
      completed: false,
      dueDate: input.dueDate,
      startTime: input.startTime ?? undefined,
      endTime: input.endTime ?? undefined,
      repetition: input.repetition,
      createdAt: now,
      updatedAt: now,
    };
    const created = dbCreateTodo(todo);
    notifyTodoChange();
    return created;
  }

  update(id: string, input: TodoUpdate): Todo | TodoCompletionResult | undefined {
    const updated = updateTodo.immediate(id, input);
    if (updated) notifyTodoChange();
    return updated;
  }

  delete(id: string): boolean {
    const deleted = dbDeleteTodo(id);
    if (deleted) notifyTodoChange();
    return deleted;
  }

}
