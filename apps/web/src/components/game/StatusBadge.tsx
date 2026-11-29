import type { GameStatus } from '@dashylife/shared';
import { getStatusLabel } from '../../utils/gameUtils';

export function StatusBadge({ status }: { status: GameStatus }) {
  return (
    <span
      className="game-status-badge"
      data-status={status}
    >
      {getStatusLabel(status)}
    </span>
  );
}
