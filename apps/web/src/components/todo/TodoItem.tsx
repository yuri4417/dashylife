import { Check, Clock3, Edit3, Repeat2, Trash2 } from 'lucide-react';
import type { Todo } from '@dashylife/shared';
import { getDueDateDisplay, getTodoHighlight } from '../../utils/todoUtils';
import { formatDate } from '../../utils/dateUtils';

interface TodoItemProps {
  todo: Todo;
  completed?: boolean;
  onEdit: (todo: Todo) => void;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TodoItem({ todo, completed = false, onEdit, onComplete, onDelete }: TodoItemProps) {
  const highlight = completed ? '' : getTodoHighlight(todo);
  const timeRange = todo.startTime && todo.endTime ? `${todo.startTime}–${todo.endTime}` : todo.startTime || todo.endTime;

  return (
    <li
      className={`todo-item ${completed ? 'is-completed' : ''} ${
        highlight === 'overdue' ? 'is-overdue' : ''
      } ${highlight === 'due-soon' ? 'is-due-soon' : ''}`}
    >
      {completed ? (
        <span className="todo-complete-mark" aria-label="Tarefa concluída">
          <Check size={15} aria-hidden="true" />
        </span>
      ) : (
        <span className="todo-checkbox-wrap">
          <input
            type="checkbox"
            checked={todo.completed}
            onChange={() => onComplete(todo.id)}
            aria-label={`Concluir tarefa ${todo.title}`}
          />
          <Check aria-hidden="true" />
        </span>
      )}
      <div className="todo-copy">
        {completed ? (
          <div className="todo-title todo-title-completed">{todo.title}</div>
        ) : (
          <button type="button" onClick={() => onEdit(todo)} className="todo-title" aria-label={`Editar tarefa ${todo.title}`}>
            {todo.title}
          </button>
        )}
        {todo.description && <p className="todo-description">{todo.description}</p>}
        {(timeRange || todo.repetition) && (
          <div className="todo-extra-meta">
            {timeRange && <span><Clock3 size={12} aria-hidden="true" />{timeRange}</span>}
            {todo.repetition && (
              <span
                title={`Repete a cada ${todo.repetition.interval} ${todo.repetition.type === 'hours' ? 'horas' : todo.repetition.type === 'days' ? 'dias' : 'semanas'}`}
              >
                <Repeat2 size={12} aria-hidden="true" />
                {todo.repetition.interval}× {todo.repetition.type === 'hours' ? 'h' : todo.repetition.type === 'days' ? 'd' : 'sem'}
              </span>
            )}
          </div>
        )}
      </div>
      {todo.dueDate && (
        <span className={`todo-due-date ${highlight ? `is-${highlight}` : ''}`}>
          {completed ? formatDate(todo.dueDate.slice(0, 10)) : getDueDateDisplay(todo)}
        </span>
      )}
      {!completed && (
        <div className="todo-actions">
          <button type="button" aria-label={`Editar tarefa ${todo.title}`} onClick={() => onEdit(todo)} title="Editar tarefa">
            <Edit3 size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`Excluir tarefa ${todo.title}`}
            onClick={() => onDelete(todo.id)}
            title="Excluir tarefa"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </li>
  );
}
