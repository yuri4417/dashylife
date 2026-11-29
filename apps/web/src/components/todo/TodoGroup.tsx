import type { Todo } from '@dashylife/shared';
import { formatGroupDate, type TodoGroup as TodoGroupData } from '../../utils/todoUtils';
import { TodoItem } from './TodoItem';

interface TodoGroupProps {
  group: TodoGroupData;
  completed?: boolean;
  onEdit: (todo: Todo) => void;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TodoGroup({ group, completed = false, onEdit, onComplete, onDelete }: TodoGroupProps) {
  return (
    <section className="todo-group" aria-label={formatGroupDate(group.date)}>
      <div className="todo-group-heading">
        <span>
          {formatGroupDate(group.date)}
        </span>
        <span className="todo-group-count">{group.todos.length}</span>
        <div aria-hidden="true" />
      </div>
      <ul className="todo-items">
        {group.todos.map((todo) => (
          <TodoItem
            key={todo.id}
            todo={todo}
            completed={completed}
            onEdit={onEdit}
            onComplete={onComplete}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </section>
  );
}
