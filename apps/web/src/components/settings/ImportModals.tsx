import { useRef } from 'react';
import { FileJson, Upload, X } from 'lucide-react';
import type { ImportError, ReviewedGame } from '../../hooks/useGameImport';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface ImportModalProps {
  file: File | null;
  inProgress: boolean;
  onFileChange: (file: File | null) => void;
  onClose: () => void;
  onProcess: () => void;
}

export function ImportModal({ file, inProgress, onFileChange, onClose, onProcess }: ImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clearFile = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    onFileChange(null);
  };

  return (
    <Modal
      title="Importar biblioteca"
      onClose={onClose}
      dismissible={!inProgress}
      icon={<FileJson size={20} className="text-accent" />}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={inProgress}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={onProcess} disabled={!file || inProgress} className="flex items-center gap-2">
            <Upload size={16} /> {inProgress ? 'Processando…' : 'Processar'}
          </Button>
        </>
      }
    >
      <div>
        <label htmlFor="import-json-file" className="mb-1.5 block text-sm font-semibold">Arquivo JSON</label>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          disabled={inProgress}
          onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
          className="peer sr-only"
          id="import-json-file"
        />
        <label
          htmlFor="import-json-file"
          aria-hidden="true"
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-surface px-4 py-8 text-sm text-tertiary hover:bg-surface-active peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
        >
          <Upload size={20} className="flex-shrink-0" />
          <span className="truncate">
            {file ? file.name : 'Clique para selecionar o arquivo JSON'}
          </span>
        </label>
        {file && (
          <div className="mt-2 flex items-center justify-between rounded-lg border border-border-subtle bg-surface px-3 py-2">
            <span className="flex min-w-0 items-center gap-2 text-sm text-primary">
              <FileJson size={14} className="flex-shrink-0 text-tertiary" />
              <span className="truncate">{file.name}</span>
            </span>
            <button
              type="button"
              aria-label="Remover arquivo"
              disabled={inProgress}
              onClick={clearFile}
              className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md text-tertiary transition-colors hover:bg-surface-active hover:text-danger"
            >
              <X size={14} />
            </button>
          </div>
        )}
        <p className="mt-1.5 text-xs text-tertiary">
          Formato esperado: array de objetos com name, launcher, status, date, description, tags
        </p>
      </div>
    </Modal>
  );
}

interface ImportReviewModalProps {
  errors: ImportError[];
  validImports: ReviewedGame[];
  inProgress: boolean;
  onClose: () => void;
  onApply: () => void;
}

export function ImportReviewModal({ errors, validImports, inProgress, onClose, onApply }: ImportReviewModalProps) {
  return (
    <Modal
      title="Revisar importação"
      onClose={onClose}
      dismissible={!inProgress}
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={inProgress}>
            Fechar
          </Button>
          <Button variant="primary" onClick={onApply} disabled={inProgress || validImports.length === 0}>
            {inProgress ? 'Importando…' : `Importar pendentes (${validImports.length})`}
          </Button>
        </>
      }
    >
      {errors.length > 0 && (
        <div className="mb-5 rounded-lg border border-danger/25 bg-danger/5 p-4">
          <h3 className="mb-2 text-sm font-semibold text-danger">Itens com erro ({errors.length})</h3>
          <ul className="max-h-40 space-y-2 overflow-y-auto">
            {errors.map((err, idx) => (
              <li
                key={err.index >= 0 ? `error-${err.index}` : `error-fallback-${idx}`}
                className="text-sm text-danger"
              >
                {err.index >= 0 ? `Item ${err.index + 1}: ` : ''}
                {err.errors.join(', ')}
              </li>
            ))}
          </ul>
        </div>
      )}
      {validImports.length > 0 && (
        <div className="mb-5 rounded-lg border border-border bg-surface-active p-4">
          <h3 className="mb-2 text-sm font-semibold">
            Prontos para importar ({validImports.length})
          </h3>
          <ul className="max-h-40 space-y-1 overflow-y-auto">
            {validImports.map(({ game, requestId }) => (
              <li key={requestId} className="text-xs text-primary">
                {game.title} ({game.platform}) - {game.status}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
