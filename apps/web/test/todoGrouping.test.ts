import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Todo } from '@dashylife/shared';
import { getDueDateDisplay, groupTodosByDate } from '../src/utils/todoUtils.ts';

test('date-only and timestamp deadlines share their calendar day without changing stored times', () => {
  const base = { title: 'Tarefa', completed: false, createdAt: '2026-12-01', updatedAt: '2026-12-01' };
  const tasks: Todo[] = [
    { ...base, id: 'date', dueDate: '2026-12-24' },
    { ...base, id: 'timestamp', dueDate: '2026-12-24T23:00:00-03:00', startTime: '23:00', endTime: '23:30' },
    { ...base, id: 'undated' },
  ];
  const groups = groupTodosByDate(tasks);
  assert.deepEqual(groups.map(group => group.date), ['sem-data', '2026-12-24']);
  assert.deepEqual(groups[1].todos, tasks.slice(0, 2));
  assert.equal(groups[1].todos[1].startTime, '23:00');
  assert.equal(groups[1].todos[1].dueDate, '2026-12-24T23:00:00-03:00');
  assert.equal(getDueDateDisplay(tasks[0]), getDueDateDisplay(tasks[1]));
});
