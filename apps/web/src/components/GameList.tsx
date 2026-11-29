import { Download, Plus, Search } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Game, GameListSettings } from '@dashylife/shared';
import type { Collection } from '../hooks/useCollection';
import { useGames } from '../hooks/useGames';
import { Button } from './ui/Button';
import { EmptyState, ErrorState, LoadingState } from './ui/States';
import { GameFilters } from './game/GameFilters';
import { GameModal } from './game/GameModal';
import { GameTable } from './game/GameTable';
import './GameList.css';

export function GameList({
  collection,
  settings,
  initialGameId,
}: {
  collection: Collection<Game>;
  settings: GameListSettings;
  initialGameId?: string;
}) {
  const {
    loading,
    error,
    modalOpen,
    isEditing,
    formData,
    searchQuery,
    sortConfig,
    platformFilter,
    statusFilter,
    modalError,
    errorField,
    games,
    visiblePlatforms,
    allPlatforms,
    filteredGames,
    loadGames,
    setSearchQuery,
    openCreateModal,
    openEditModal,
    closeModal,
    updateForm,
    saveGame,
    deleteGame,
    handleSort,
    handlePlatformFilterChange,
    handleStatusFilterChange,
    handleExportFilteredJSON,
  } = useGames(collection, settings);

  const openedInitialGames = useRef(new Set<string>());
  useEffect(() => {
    if (!initialGameId || loading || openedInitialGames.current.has(initialGameId)) return;
    const game = games.find((item) => item.id === initialGameId);
    if (!game) return;
    openedInitialGames.current.add(initialGameId);
    openEditModal(game);
  }, [games, initialGameId, loading, openEditModal]);

  if (loading) {
    return (
      <div className="module-page max-w-6xl mx-auto w-full">
        <ListHeader onCreate={openCreateModal} onExport={handleExportFilteredJSON} />
        <LoadingState />
      </div>
    );
  }

  if (error && collection.items.length === 0) {
    return (
      <div className="module-page max-w-6xl mx-auto w-full">
        <ListHeader onCreate={openCreateModal} onExport={handleExportFilteredJSON} />
        <ErrorState message={error} onRetry={loadGames} />
      </div>
    );
  }

  const hasActiveFilters = searchQuery || platformFilter.length > 0 || statusFilter.length > 0;
  const clearFilters = () => {
    setSearchQuery('');
    platformFilter.forEach((platform) => handlePlatformFilterChange(platform, false));
    statusFilter.forEach((status) => handleStatusFilterChange(status, false));
  };

  return (
    <div className="module-page max-w-6xl mx-auto w-full">
      <ListHeader onCreate={openCreateModal} onExport={handleExportFilteredJSON} />
      <section className="panel gamelist-panel" aria-label="Biblioteca de jogos">
        <div className="game-library-toolbar">
          <label className="game-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Buscar na biblioteca"
              aria-label="Buscar jogos por título ou descrição"
            />
          </label>
          <span className="game-result-count" aria-live="polite">
            {filteredGames.length} {filteredGames.length === 1 ? 'jogo' : 'jogos'}
          </span>
        </div>
        {error && <ErrorState message={error} onRetry={loadGames} />}
        <GameFilters
          allPlatforms={allPlatforms}
          platformFilter={platformFilter}
          statusFilter={statusFilter}
          onPlatformChange={handlePlatformFilterChange}
          onStatusChange={handleStatusFilterChange}
          onClear={clearFilters}
          hasActiveFilters={Boolean(hasActiveFilters)}
        />

        {filteredGames.length === 0 ? (
          <div className="gamelist-empty">
            <EmptyState
              message={
                hasActiveFilters
                  ? 'Nenhum jogo encontrado com esses filtros.'
                  : 'Nenhum jogo encontrado. Crie seu primeiro jogo!'
              }
            />
          </div>
        ) : (
          <GameTable
            games={filteredGames}
            sortKey={sortConfig.key}
            sortDirection={sortConfig.direction}
            onSort={handleSort}
            onEdit={openEditModal}
            onDelete={deleteGame}
          />
        )}
      </section>

      {modalOpen && (
        <GameModal
          isEditing={isEditing}
          formData={formData}
          visiblePlatforms={visiblePlatforms}
          modalError={modalError}
          errorField={errorField}
          onClose={closeModal}
          onUpdateForm={updateForm}
          onSave={saveGame}
        />
      )}
    </div>
  );
}

function ListHeader({ onCreate, onExport }: { onCreate: () => void; onExport: () => void }) {
  return (
    <div className="page-heading module-heading">
      <div>
        <h1>GameList</h1>
        <p>Veja o que está jogando, o que quer jogar e o que já concluiu.</p>
      </div>
      <div className="gamelist-heading-actions">
        <button
          type="button"
          onClick={onExport}
          className="gamelist-export-button"
          title="Exportar jogos filtrados"
          aria-label="Exportar jogos filtrados como JSON"
        >
          <Download size={16} aria-hidden="true" />
        </button>
        <Button variant="primary" onClick={() => onCreate()} className="gamelist-create-button">
          <Plus size={16} aria-hidden="true" />
          Novo jogo
        </Button>
      </div>
    </div>
  );
}
