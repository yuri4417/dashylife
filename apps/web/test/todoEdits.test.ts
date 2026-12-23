import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Todo } from '@dashylife/shared';
import { buildTodoEdits } from '../src/utils/todoUtils.ts';

const original: Todo = {
  id: 'task', title: 'Original', description: 'Descrição anterior', completed: false,
  dueDate: '2026-12-23T23:00:00-03:00', startTime: '09:00', endTime: '10:00',
  repetition: { type: 'weeks', interval: 1, weekdays: [1, 5] },
  createdAt: '2026-12-23', updatedAt: '2026-12-23',
};
const visible = { ...original, dueDate: '2026-12-23' };

test('description-only edits omit unchanged title, date, time pair and recurrence', () => {
  const patch = buildTodoEdits(original, { ...visible, description: 'Nova descrição',
    repetition: { type: 'weeks', interval: 1, weekdays: [5, 1] } }, false);
  assert.deepEqual(patch, { description: 'Nova descrição' });
  assert.deepEqual(buildTodoEdits(original, visible, true), {});
});

test('explicitly reselecting the visible day repairs invalid legacy timestamps', () => {
  for (const timestamp of ['2026-12-23T25:00:00.000Z', '2026-12-23T24:00:00.000Z']) {
    const legacy = { ...original, dueDate: timestamp };
    assert.deepEqual(buildTodoEdits(legacy, visible, false), {});
    assert.deepEqual(buildTodoEdits(legacy, visible, true), { dueDate: '2026-12-23' });
  }
});

test('editing either time sends both and clearing optional fields sends null', () => {
  assert.deepEqual(buildTodoEdits(original, { ...visible, endTime: '11:00' }, false),
    { startTime: '09:00', endTime: '11:00' });
  assert.deepEqual(buildTodoEdits(original, { ...visible, startTime: '', endTime: '', description: '', dueDate: '', repetition: undefined }, true),
    { startTime: null, endTime: null, description: null, dueDate: null, repetition: null });
});
