import { useCallback, useMemo, useRef, useState } from 'react';
import type { Repetition, Todo, TodoCompletionResult } from '@dashylife/shared';
import { createTodo, deleteTodo as apiDeleteTodo, updateTodo } from '../utils/api';
import { buildTodoEdits, filterTodos, groupTodosByDate } from '../utils/todoUtils';
import { isTodoDueDate } from '../utils/dateUtils';
import { useBodyScrollLock } from './useBodyScrollLock';
import type { Collection } from './useCollection';

export interface TodoModalFormData {
  title: string;
  description: string;
  dueDate: string;
  startTime: string;
  endTime: string;
  repetitionEnabled: boolean;
  repetitionType: 'hours' | 'days' | 'weeks';
  repetitionInterval: number;
  repetitionWeekdays: number[];
}

const EMPTY_FORM: TodoModalFormData = {
  title: '',
  description: '',
  dueDate: '',
  startTime: '',
  endTime: '',
  repetitionEnabled: false,
  repetitionType: 'days',
  repetitionInterval: 1,
  repetitionWeekdays: [],
};

function toFormData(todo: Todo): TodoModalFormData {
  return {
    title: todo.title,
    description: todo.description || '',
    dueDate: todo.dueDate?.slice(0, 10) || '',
    startTime: todo.startTime || '',
    endTime: todo.endTime || '',
    repetitionEnabled: !!todo.repetition,
    repetitionType: todo.repetition?.type || 'days',
    repetitionInterval: todo.repetition?.interval || 1,
    repetitionWeekdays: todo.repetition?.weekdays || [],
  };
}

export function useTodos(
  { items: todos, loading, error, load: loadTodos, updateItems }: Collection<Todo>,
  showCompleted = false,
) {
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const savePending = useRef(false);
  const [original, setOriginal] = useState<Todo | null>(null);
  const [formData, setFormData] = useState<TodoModalFormData>(EMPTY_FORM);
  const [dateSelected, setDateSelected] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalError, setModalError] = useState('');
  const [errorField, setErrorField] = useState<keyof TodoModalFormData | null>(null);

  const isEditing = original !== null;

  useBodyScrollLock(modalOpen);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setOriginal(null);
    setFormData(EMPTY_FORM);
    setDateSelected(false);
    setModalError('');
    setErrorField(null);
  }, []);

  const openEditModal = useCallback((todo: Todo) => {
    setOriginal(todo);
    setDateSelected(false);
    setFormData(toFormData(todo));
    setModalOpen(true);
  }, []);

  const openCreateModal = useCallback((dueDate?: string) => {
    setOriginal(null);
    setFormData({ ...EMPTY_FORM, dueDate: typeof dueDate === 'string' ? dueDate : '' });
    setDateSelected(false);
    setModalOpen(true);
  }, []);

  const updateForm = useCallback((field: keyof TodoModalFormData, value: string) => {
    if (field === 'dueDate') setDateSelected(true);
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const setRepetitionWeekdays = useCallback((days: number[]) => {
    setFormData((prev) => ({ ...prev, repetitionWeekdays: days }));
  }, []);

  const setRepetitionEnabled = useCallback((enabled: boolean) => {
    setFormData((prev) => ({ ...prev, repetitionEnabled: enabled }));
  }, []);

  const saveTodo = useCallback(async () => {
    if (savePending.current) return;
    setErrorField(null);
    setModalError('');
    const repetition: Repetition | undefined = formData.repetitionEnabled
      ? { type: formData.repetitionType, interval: Math.max(1, Math.floor(Number(formData.repetitionInterval) || 1)), ...(formData.repetitionType === 'weeks' && formData.repetitionWeekdays.length ? { weekdays: formData.repetitionWeekdays } : {}) }
      : undefined;
    const edits = original ? buildTodoEdits(original, { ...formData, repetition }, dateSelected) : null;
    if (edits && Object.keys(edits).length === 0) {
      closeModal();
      return;
    }
    if ((!edits || edits.title !== undefined) && !formData.title.trim()) {
      setModalError('O título é obrigatório.');
      setErrorField('title');
      return;
    }
    if ((!edits || edits.description !== undefined) && formData.description.length > 500) {
      setModalError('A descrição não pode ter mais de 500 caracteres.');
      setErrorField('description');
      return;
    }

    const timesChanged = !edits || edits.startTime !== undefined || edits.endTime !== undefined;
    const dateChanged = !edits || edits.dueDate !== undefined;
    if (timesChanged && (!!formData.startTime !== !!formData.endTime || (formData.startTime && formData.endTime === formData.startTime))) {
      setModalError('Informe horários de início e fim válidos.');
      setErrorField('startTime');
      return;
    }
    if (dateChanged || edits?.repetition !== undefined) {
      const current = original && (todos.find(todo => todo.id === original.id) ?? original);
      const effectiveDate = edits ? (dateChanged ? edits.dueDate : current?.dueDate) : formData.dueDate;
      const effectiveRepeat = edits ? (edits.repetition === undefined ? current?.repetition : edits.repetition) : repetition;
      if (effectiveRepeat && !isTodoDueDate(effectiveDate)) {
        setModalError('Informe uma data inicial válida para a tarefa recorrente.');
        setErrorField('dueDate');
        return;
      }
    }
    if (!edits && formData.startTime && !isTodoDueDate(formData.dueDate)) {
      setModalError('Informe uma data válida para a tarefa com horário.');
      setErrorField('dueDate');
      return;
    }

    savePending.current = true;
    setSaving(true);
    try {
      if (original && edits) {
        const { updated } = await updateTodo(original.id, edits);
        updateItems((prev) => prev.map((t) => (t.id === original.id ? updated : t)));
      } else {
        const created = await createTodo({
          title: formData.title,
          description: formData.description || undefined,
          dueDate: formData.dueDate || undefined,
          startTime: formData.startTime || undefined,
          endTime: formData.endTime || undefined,
          repetition,
        });
        updateItems((prev) => [created, ...prev.filter((todo) => todo.id !== created.id)]);
      }
      closeModal();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : isEditing ? 'Erro ao atualizar tarefa' : 'Erro ao criar tarefa',
      );
    } finally {
      savePending.current = false;
      setSaving(false);
    }
  }, [formData, dateSelected, isEditing, original, todos, closeModal, updateItems]);

  const completeTodo = useCallback(async (id: string): Promise<TodoCompletionResult | undefined> => {
    setMutationError(null);
    try {
      const result = await updateTodo(id, { completed: true });
      updateItems((prev) => {
        const tasks = prev.map((todo) => todo.id === id ? result.updated : todo);
        return result.next ? [result.next, ...tasks.filter((todo) => todo.id !== result.next?.id)] : tasks;
      });
      return result;
    } catch (err) {
      setMutationError(err instanceof Error ? err.message : 'Não foi possível concluir a tarefa. Tente novamente.');
      return undefined;
    }
  }, [updateItems]);

  const deleteTodo = useCallback(async (id: string) => {
    setMutationError(null);
    try {
      await apiDeleteTodo(id);
      updateItems((prev) => prev.filter((t) => t.id !== id));
    } catch {
      setMutationError('Não foi possível excluir a tarefa. Tente novamente.');
    }
  }, [updateItems]);

  const groupedTodos = useMemo(
    () => groupTodosByDate(filterTodos(todos, searchQuery, showCompleted)),
    [todos, searchQuery, showCompleted],
  );

  return {
    todos,
    loading,
    error,
    mutationError,
    saving,
    modalOpen,
    isEditing,
    formData,
    searchQuery,
    modalError,
    errorField,
    groupedTodos,
    loadTodos,
    setSearchQuery,
    openCreateModal,
    openEditModal,
    closeModal,
    updateForm,
    setRepetitionEnabled,
    setRepetitionWeekdays,
    saveTodo,
    completeTodo,
    deleteTodo,
  };
}
