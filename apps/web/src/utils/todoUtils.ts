import type { Todo, UpdateTodoInput } from '@dashylife/shared';
import { formatDate, getDueStatus, isTodoDueDate } from './dateUtils.ts';

export type TodoHighlight = '' | 'overdue' | 'due-soon';

export function getTodoHighlight(todo: Todo): TodoHighlight {
  if (!todo.dueDate) return '';
  const status = getDueStatus(todo.dueDate);
  if (status === 'overdue') return 'overdue';
  if (status === 'due-soon') return 'due-soon';
  return '';
}

export function getDueDateDisplay(todo: Todo): string {
  if (!todo.dueDate) return '';
  const status = getDueStatus(todo.dueDate);
  const day = formatDate(todo.dueDate.slice(0, 10));
  if (status === 'overdue') return `Vencida em ${day}`;
  if (status === 'due-soon') return `Vence em ${day}`;
  return day;
}

export function formatGroupDate(dateKey: string): string {
  if (dateKey === 'sem-data') return 'Sem data';
  const date = new Date(dateKey);
  const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];
  return `${days[date.getUTCDay()]}, ${date.getUTCDate()} de ${months[date.getUTCMonth()]} de ${date.getUTCFullYear()}`;
}

export function filterTodos(todos: Todo[], searchQuery: string, completed = false): Todo[] {
  const query = searchQuery.trim().toLowerCase();
  return todos
    .filter((todo) => todo.completed === completed)
    .filter((todo) => {
      if (!query) return true;
      return (
        todo.title.toLowerCase().includes(query) ||
        (todo.description?.toLowerCase().includes(query) ?? false)
      );
    });
}

export interface TodoGroup {
  date: string;
  todos: Todo[];
}

export function groupTodosByDate(filtered: Todo[]): TodoGroup[] {
  const groups: Record<string, Todo[]> = {};
  for (const todo of filtered) {
    const key = todo.dueDate?.slice(0, 10) || 'sem-data';
    (groups[key] ??= []).push(todo);
  }
  return Object.keys(groups)
    .sort((a, b) => {
      if (a === 'sem-data') return -1;
      if (b === 'sem-data') return 1;
      return a.localeCompare(b);
    })
    .map((key) => ({ date: key, todos: groups[key] }));
}

type EditableTodo = Pick<Todo, 'title' | 'description' | 'dueDate' | 'startTime' | 'endTime' | 'repetition'>;

export function buildTodoEdits(original: Todo, draft: EditableTodo, dateSelected: boolean): Omit<UpdateTodoInput, 'id' | 'completed'> {
  const edits: Omit<UpdateTodoInput, 'id' | 'completed'> = {};
  if (draft.title !== original.title) edits.title = draft.title;
  if ((draft.description || '') !== (original.description || '')) edits.description = draft.description || null;

  const day = draft.dueDate || '';
  if (day !== (original.dueDate?.slice(0, 10) || '') || (dateSelected && day && !isTodoDueDate(original.dueDate))) {
    edits.dueDate = day || null;
  }

  if ((draft.startTime || '') !== (original.startTime || '') || (draft.endTime || '') !== (original.endTime || '')) {
    edits.startTime = draft.startTime || null;
    edits.endTime = draft.endTime || null;
  }

  const oldRepeat = original.repetition;
  const repeat = draft.repetition;
  if (repeat?.type !== oldRepeat?.type || repeat?.interval !== oldRepeat?.interval
    || String([...(repeat?.weekdays ?? [])].sort()) !== String([...(oldRepeat?.weekdays ?? [])].sort())) {
    edits.repetition = repeat ?? null;
  }
  return edits;
}
