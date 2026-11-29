import { Check, Filter } from 'lucide-react';
import type { GameStatus } from '@dashylife/shared';
import { GAME_STATUS_OPTIONS } from '../../utils/gameUtils';

interface GameFiltersProps {
  allPlatforms: string[];
  platformFilter: string[];
  statusFilter: GameStatus[];
  onPlatformChange: (platform: string, checked: boolean) => void;
  onStatusChange: (status: GameStatus, checked: boolean) => void;
  onClear: () => void;
  hasActiveFilters: boolean;
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="game-filter-chip"
      aria-pressed={active}
    >
      {active && <Check size={12} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function GameFilters({
  allPlatforms,
  platformFilter,
  statusFilter,
  onPlatformChange,
  onStatusChange,
  onClear,
  hasActiveFilters,
}: GameFiltersProps) {
  return (
    <div className="game-filters">
      <div className="game-filters-heading">
        <span><Filter size={15} aria-hidden="true" /> Filtrar biblioteca</span>
        {hasActiveFilters && (
          <button type="button" onClick={onClear} className="game-clear-filters">
            Limpar filtros
          </button>
        )}
      </div>
      <div className="game-filter-groups">
        <fieldset className="game-filter-group">
          <legend>Plataforma</legend>
          {allPlatforms.length > 0 ? (
            <div className="game-filter-options">
              {allPlatforms.map((platform) => (
                <FilterChip
                  key={platform}
                  active={platformFilter.includes(platform)}
                  onClick={() => onPlatformChange(platform, !platformFilter.includes(platform))}
                >
                  {platform}
                </FilterChip>
              ))}
            </div>
          ) : (
            <span className="game-filter-empty">Nenhuma plataforma configurada.</span>
          )}
        </fieldset>
        <fieldset className="game-filter-group">
          <legend>Status</legend>
          <div className="game-filter-options">
            {GAME_STATUS_OPTIONS.map((status) => (
              <FilterChip
                key={status.value}
                active={statusFilter.includes(status.value)}
                onClick={() => onStatusChange(status.value, !statusFilter.includes(status.value))}
              >
                {status.label}
              </FilterChip>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
