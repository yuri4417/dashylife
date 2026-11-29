import { ArrowDown, ArrowUp } from 'lucide-react';
import type { Game } from '@dashylife/shared';
import { SelectInput } from '../ui/FormField';
import { GameCards } from './GameCards';

interface GameTableProps {
  games: Game[];
  sortKey: keyof Game;
  sortDirection: 'asc' | 'desc';
  onSort: (key: keyof Game) => void;
  onEdit: (game: Game) => void;
  onDelete: (id: string) => void;
}

const COLUMNS = [
  { key: 'title', label: 'Título' },
  { key: 'platform', label: 'Plataforma' },
  { key: 'status', label: 'Status' },
  { key: 'date', label: 'Data' },
  { key: 'description', label: 'Descrição' },
  { key: 'tags', label: 'Tags' },
] as const;

export function GameTable({ games, sortKey, sortDirection, onSort, onEdit, onDelete }: GameTableProps) {
  const directionLabel = sortDirection === 'asc' ? 'crescente' : 'decrescente';
  return (
    <>
      <div className="game-sort">
        <span>Ordenar por</span>
        <SelectInput
          label="Ordenar jogos por"
          value={sortKey}
          onValueChange={(value) => onSort(value as keyof Game)}
        >
          {COLUMNS.map((column) => (
            <option key={column.key} value={column.key}>
              {column.label}
            </option>
          ))}
        </SelectInput>
        <button
          type="button"
          className="sort-direction"
          onClick={() => onSort(sortKey)}
          aria-label={`Alterar ordem atual, ${directionLabel}`}
        >
          {sortDirection === 'asc' ? (
            <ArrowUp size={14} aria-hidden="true" />
          ) : (
            <ArrowDown size={14} aria-hidden="true" />
          )}
          {sortDirection === 'asc' ? 'Crescente' : 'Decrescente'}
        </button>
      </div>
      <GameCards games={games} onEdit={onEdit} onDelete={onDelete} />
    </>
  );
}
