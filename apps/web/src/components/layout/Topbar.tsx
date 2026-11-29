import { ChevronRight } from 'lucide-react';
import { Brand } from './Sidebar';
import { sectionHref } from './navigation';

export function Topbar({ section, moduleCount }: { section: string; moduleCount: number | null }) {
  return (
    <header className="panorama-topbar">
      <div className="topbar-inner">
        <div className="mobile-brand"><Brand /></div>
        <div className="panorama-breadcrumb">
          <span>Meu espaço</span><ChevronRight size={15} aria-hidden="true" /><strong>{section}</strong>
        </div>
        {moduleCount !== null && (
          <a className="topbar-modules" href={sectionHref('settings')}>
            <span aria-hidden="true" />{moduleCount} {moduleCount === 1 ? 'módulo ativo' : 'módulos ativos'}
          </a>
        )}
      </div>
    </header>
  );
}
