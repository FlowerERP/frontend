export interface NavItem {
  id: string;
  label: string;
  icon: string;
  href: string;
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', href: '/' },
  { id: 'lifecycle', label: 'Lifecycle', icon: 'lifecycle', href: '/lifecycle' },
  { id: 'analytics', label: 'Analytics', icon: 'analytics', href: '/analytics' },
  { id: 'projects', label: 'Projects', icon: 'projects', href: '/projects' },
  { id: 'team', label: 'Team', icon: 'team', href: '/team' },
];

export const DOCS_NAV_ITEMS: NavItem[] = [
  { id: 'data-library', label: 'Data Library', icon: 'library', href: '/data-library' },
  { id: 'reports', label: 'Reports', icon: 'reports', href: '/reports' },
  { id: 'word-assistant', label: 'Word Assistant', icon: 'word', href: '/word-assistant' },
  { id: 'more', label: 'More', icon: 'more', href: '/more' },
];