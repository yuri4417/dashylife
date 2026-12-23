import { Check, ListTodo, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import type { Todo } from '@dashylife/shared';
import type { Collection } from '../hooks/useCollection';
import { useTodos } from '../hooks/useTodos';
import { ActionButton } from './ui/Button';
import { EmptyState, ErrorState, LoadingState } from './ui/States';
import { TodoGroup } from './todo/TodoGroup';
import { TodoModal } from './todo/TodoModal';
import './TodoList.css';

export function TodoList({ collection }: { collection: Collection<Todo> }) {
  const [showCompleted, setShowCompleted] = useState(false);
  const {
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
    todos,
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
  } = useTodos(collection, showCompleted);

  const pendingCount = todos.filter((todo) => !todo.completed).length;
  const completedCount = todos.length - pendingCount;

  if (loading) {
    return (
      <div className="module-page max-w-6xl mx-auto w-full">
        <ListHeader onCreate={openCreateModal} />
        <LoadingState />
      </div>
    );
  }

  if (error && collection.items.length === 0) {
    return (
      <div className="module-page max-w-6xl mx-auto w-full">
        <ListHeader onCreate={openCreateModal} />
        <ErrorState message={error} onRetry={loadTodos} />
      </div>
    );
  }

  const emptyMessage = showCompleted
    ? searchQuery
      ? 'Nenhuma tarefa concluída encontrada.'
      : 'Ainda não há tarefas concluídas.'
    : searchQuery
      ? 'Nenhuma tarefa pendente encontrada.'
      : 'Nenhuma tarefa encontrada. Crie sua primeira tarefa!';

  return (
    <div className="module-page max-w-6xl mx-auto w-full">
      <ListHeader onCreate={openCreateModal} />
      <section className="panel tasks-panel" aria-label="Lista de tarefas">
        <div className="tasks-toolbar">
          <label className="tasks-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Buscar tarefas"
              aria-label="Buscar tarefas por título ou descrição"
            />
          </label>
          <div className="tasks-status-filter" role="group" aria-label="Filtrar tarefas por status">
            <button
              type="button"
              onClick={() => setShowCompleted(false)}
              aria-pressed={!showCompleted}
            >
              <ListTodo size={15} aria-hidden="true" />
              Pendentes
              <span>{pendingCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCompleted(true)}
              aria-pressed={showCompleted}
            >
              <Check size={15} aria-hidden="true" />
              Concluídas
              <span>{completedCount}</span>
            </button>
          </div>
        </div>

        {error && <ErrorState message={error} onRetry={loadTodos} />}
        {mutationError && <p role="alert" className="tasks-alert">{mutationError}</p>}

        {groupedTodos.length === 0 ? (
          <div className="tasks-empty">
            <EmptyState message={emptyMessage} />
          </div>
        ) : (
          <div className="tasks-results">
            {groupedTodos.map((group) => (
              <TodoGroup
                key={group.date}
                group={group}
                completed={showCompleted}
                onEdit={openEditModal}
                onComplete={completeTodo}
                onDelete={deleteTodo}
              />
            ))}
          </div>
        )}
      </section>

      {modalOpen && (
        <TodoModal
          isEditing={isEditing}
          formData={formData}
          modalError={modalError}
          saving={saving}
          errorField={errorField}
          onClose={closeModal}
          onUpdateForm={updateForm}
          onToggleRepetition={setRepetitionEnabled}
          onWeekdaysChange={setRepetitionWeekdays}
          onSave={saveTodo}
        />
      )}
    </div>
  );
}

function ListHeader({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="page-heading module-heading">
      <div>
        <h1>Tarefas</h1>
        <p>Organize seus prazos e acompanhe o que falta concluir.</p>
      </div>
      <ActionButton onClick={() => onCreate()} className="tasks-create-button">
        <Plus size={16} aria-hidden="true" />
        Nova tarefa
      </ActionButton>
    </div>
  );
}

