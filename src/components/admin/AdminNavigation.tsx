import React from 'react';
import { LayoutDashboard, Users, Settings } from 'lucide-react';

interface AdminNavigationProps {
  currentPath: string;
}

export const AdminNavigation: React.FC<AdminNavigationProps> = ({ currentPath }) => {
  const items = [
    {
      label: 'Dashboard',
      href: '/admin',
      icon: LayoutDashboard,
      active: currentPath === '/admin' || currentPath === '/admin/',
    },
    {
      label: 'Sessions',
      href: '/admin/sessions',
      icon: Users,
      active: currentPath.startsWith('/admin/sessions'),
    },
    {
      label: 'Settings',
      href: '/admin/settings',
      icon: Settings,
      active: currentPath.startsWith('/admin/settings'),
    },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-booth-surface/95 border-t border-booth-border/80 backdrop-blur-lg px-4 py-2 sm:py-3 shadow-2xl">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl transition-all ${
                item.active
                  ? 'text-pink-400 font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition-all ${
                  item.active ? 'bg-pink-500/15 border border-pink-500/30' : ''
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-mono tracking-wider">
                {item.label}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );
};
