import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
  icon?: ReactNode;
  dismissible?: boolean;
}

export function Modal({ title, onClose, children, footer, maxWidth = 'max-w-md', icon, dismissible = true }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    const firstField = dialog.querySelector<HTMLElement>('input:not([type="hidden"]):not([type="file"]):not([disabled]), textarea:not([disabled])');
    firstField?.focus({ preventScroll: true });
    return () => { dialog.close(); };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`panorama-dialog ${maxWidth}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose();
      }}
    >
      <header className="dialog-heading">
        <div className="flex min-w-0 items-center gap-3">
          {icon}
          <h2 id={titleId}>{title}</h2>
        </div>
        <Button variant="icon" aria-label="Fechar" disabled={!dismissible} onClick={onClose}><X size={18} aria-hidden="true" /></Button>
      </header>
      <div className="mt-4 space-y-4">{children}</div>
      {footer && <footer className="dialog-footer">{footer}</footer>}
    </dialog>
  );
}
