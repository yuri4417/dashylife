import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { sectionHref, type MenuItem, type SectionType } from './navigation';

export function Brand() {
  return (
    <a className="panorama-brand" href={sectionHref('home')} aria-label="DashyLife, visão geral">
      <span className="brand-mark" aria-hidden="true" />
      <span>dashylife<span className="brand-dot">.</span></span>
    </a>
  );
}

interface SidebarProps {
  menuItems: MenuItem[];
  activeSection: SectionType;
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ menuItems, activeSection, collapsed, onToggle }: SidebarProps) {
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <aside className="panorama-sidebar" aria-label="Menu do DashyLife">
      <div className="sidebar-brand"><Brand /></div>
      <nav id="primary-navigation" className="panorama-navigation" aria-label="Navegação principal">
        {menuItems.map(({ id, label, Icon }) => (
          <a key={id} href={sectionHref(id)} aria-current={activeSection === id ? 'page' : undefined} title={collapsed ? label : undefined}>
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
            <span>{label}</span>
          </a>
        ))}
      </nav>
      <button className="sidebar-collapse" type="button" onClick={onToggle} aria-expanded={!collapsed} aria-controls="primary-navigation" aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'} title={collapsed ? 'Expandir menu' : 'Recolher menu'}>
        <CollapseIcon size={19} aria-hidden="true" />
        <span>Recolher menu</span>
      </button>
    </aside>
  );
}
