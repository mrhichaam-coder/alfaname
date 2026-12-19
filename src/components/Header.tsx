import {
  Bookmark,
  Globe,
  Home,
  Layers,
  MapPin,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';

export type WorkspaceTab =
  | 'home'
  | 'description'
  | 'two-words'
  | 'geo'
  | 'checker'
  | 'shortlist';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  shortlistCount: number;
  onOpenShortlist: () => void;
  onOpenMobileFilters: () => void;
}

export function Header({
  theme,
  onToggleTheme,
  activeTab,
  onTabChange,
  shortlistCount,
  onOpenShortlist,
  onOpenMobileFilters,
}: HeaderProps) {
  const isGeneratorTab =
    activeTab === 'description' || activeTab === 'two-words' || activeTab === 'geo';

  const navTabs: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof Sparkles;
    badge?: number;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'description', label: 'Description', icon: Sparkles },
    { id: 'two-words', label: 'Two Words', icon: Layers },
    { id: 'geo', label: 'Geo', icon: MapPin },
    { id: 'checker', label: 'Bulk Check', icon: Globe },
    { id: 'shortlist', label: 'Shortlist', icon: Bookmark, badge: shortlistCount },
  ];

  return (
    <header className="sticky top-0 z-30 h-[60px] w-full border-b border-white/10 bg-black/80 text-white backdrop-blur-md">
      <div className="relative flex h-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {isGeneratorTab && (
            <button
              type="button"
              onClick={onOpenMobileFilters}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white transition-colors hover:border-[#E3FF00]/60 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E3FF00] lg:hidden"
              aria-label="Open generator controls"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          )}

          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onTabChange('home');
            }}
            aria-label="Alfa Name home"
            className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-white"
          >
            <img
              src="/assets/alfaname-icon-white.png"
              alt="AlfaName logo"
              className="h-8 w-8 shrink-0 select-none object-contain"
            />
            <span>
              Alfa
              <span className="font-semibold text-[#E3FF00]">
                Name
              </span>
            </span>
          </a>

          {/* Primary Workspace Navigation (centered on desktop) */}
          <nav
            aria-label="Workspace pages"
            className="hidden items-center gap-0.5 rounded-lg border border-white/12 bg-white/6 p-1 xl:absolute xl:left-1/2 xl:flex xl:-translate-x-1/2"
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#E3FF00] text-black'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {typeof tab.badge === 'number' && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive ? 'opacity-90' : 'text-white/50'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenShortlist}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/8 px-3 text-xs font-medium text-white transition-colors hover:border-[#E3FF00]/50 hover:bg-white/15"
          >
            <Bookmark className="h-3.5 w-3.5 text-[#E3FF00]" />
            <span className="hidden sm:inline">Shortlist</span>
            <span className="font-mono text-xs tabular-nums text-white/70">
              {shortlistCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white transition-colors hover:border-[#E3FF00]/50 hover:bg-white/15"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
