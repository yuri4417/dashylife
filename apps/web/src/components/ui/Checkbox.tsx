import { Check } from 'lucide-react';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  ariaLabel?: string;
}

export function Checkbox({ checked, onChange, label, ariaLabel }: CheckboxProps) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <span className="relative flex h-5 w-5 items-center justify-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-label={ariaLabel ?? label}
          className="peer h-5 w-5 appearance-none cursor-pointer rounded-md border border-tertiary checked:border-accent checked:bg-action"
        />
        <Check
          className="pointer-events-none absolute left-[3px] top-[3px] h-3.5 w-3.5 text-action-text opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden="true"
        />
      </span>
      {label && <span className="text-sm font-medium text-tertiary">{label}</span>}
    </label>
  );
}
