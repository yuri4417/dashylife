import { Pencil, Trash2 } from 'lucide-react';
import type { Game } from '@dashylife/shared';
import { formatDate } from '../../utils/dateUtils';
import { getGameInitials } from '../../utils/gameUtils';
import { StatusBadge } from './StatusBadge';
import { TagList } from './TagList';

interface GameCardsProps {
  games: Game[];
  onEdit: (game: Game) => void;
  onDelete: (id: string) => void;
}

export function GameCards({ games, onEdit, onDelete }: GameCardsProps) {
  return (
    <div className="gamelist-grid">
      {games.map((game) => (
        <article key={game.id} className="game-card">
          <div className="game-card-cover" data-status={game.status} aria-hidden="true">
            <span>{getGameInitials(game.title)}</span>
          </div>
          <div className="game-card-content">
            <header className="game-card-heading">
              <div className="game-card-title-group">
                <h2>{game.title}</h2>
                <p>{game.platform}{game.date ? ` · ${formatDate(game.date)}` : ''}</p>
              </div>
              <StatusBadge status={game.status} />
            </header>
            {game.description && <p className="game-card-description">{game.description}</p>}
            {game.tags.length > 0 && (
              <div className="game-card-tags">
                <TagList gameId={game.id} tags={game.tags} />
              </div>
            )}
            <footer className="game-card-footer">
              <div className="game-actions">
                <button
                  type="button"
                  onClick={() => onEdit(game)}
                  aria-label={`Editar ${game.title}`}
                  title="Editar jogo"
                >
                  <Pencil size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(game.id)}
                  aria-label={`Excluir ${game.title}`}
                  title="Excluir jogo"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            </footer>
          </div>
        </article>
      ))}
    </div>
  );
}
