import {
  BadgeDollarSign,
  BookOpen,
  Home,
  Layers,
  MapPin,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';

export type WorkspaceTab =
  | 'home'
  | 'description'
  | 'two-words'
  | 'geo'
  | 'checker'
  | 'find-buyer'
  | 'appraisal'
  | 'ideas'
  | 'articles'
  | 'privacy'
  | 'terms'
  | 'about'
  | 'contact';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onOpenMobileFilters: () => void;
}

export function Header({
  theme,
  onToggleTheme,
  activeTab,
  onTabChange,
  onOpenMobileFilters,
}: HeaderProps) {
  const isGeneratorTab = activeTab === 'description';

  const navTabs: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof Sparkles;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'description', label: 'Description', icon: Sparkles },
    { id: 'two-words', label: 'Two Words', icon: Layers },
    { id: 'geo', label: 'Geo', icon: MapPin },
    { id: 'find-buyer', label: 'Find Buyer', icon: Target },
    { id: 'articles', label: 'Articles', icon: BookOpen },
    { id: 'appraisal', label: 'Appraisal', icon: BadgeDollarSign },
  ];

  return (
    <header className="sticky top-0 z-30 h-[52px] w-full border-b border-neutral-200 bg-white/90 text-black backdrop-blur-md transition-colors sm:h-[60px] dark:border-white/10 dark:bg-black/85 dark:text-white">
      <div className="relative flex h-full items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {isGeneratorTab && (
            <button
              type="button"
              onClick={onOpenMobileFilters}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-300 bg-neutral-100 text-black transition-colors hover:border-black hover:bg-[#E3FF00]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black lg:hidden dark:border-white/15 dark:bg-white/8 dark:text-white dark:hover:border-[#E3FF00]/60 dark:hover:bg-white/15 dark:focus-visible:outline-[#E3FF00]"
              aria-label="Open generator controls"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          )}

          <a
            href="/"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onTabChange('home');
            }}
            aria-label="Alfa Name home"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-black sm:gap-2.5 sm:text-xl dark:text-white"
          >
            <img
              src="/assets/alfaname-icon-black.png"
              alt="AlfaName logo"
              className="block h-7 w-7 shrink-0 select-none object-contain sm:h-8 sm:w-8 dark:hidden"
            />
            <img
              src="/assets/alfaname-icon-white.png"
              alt="AlfaName logo"
              className="hidden h-7 w-7 shrink-0 select-none object-contain sm:h-8 sm:w-8 dark:block"
            />
            <span>
              Alfa
              <span className="font-semibold underline decoration-[#E3FF00] decoration-3 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                Name
              </span>
            </span>
          </a>

          {/* Primary Workspace Navigation (centered on desktop) */}
          <nav
            aria-label="Workspace pages"
            className="hidden items-center gap-0.5 rounded-lg border border-neutral-200 bg-neutral-100/90 p-1 xl:absolute xl:left-1/2 xl:flex xl:-translate-x-1/2 dark:border-white/12 dark:bg-white/6"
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
                      ? 'bg-[#E3FF00] text-black shadow-xs'
                      : 'text-neutral-600 hover:bg-white hover:text-black dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-300 bg-white text-black transition-colors hover:border-black hover:bg-[#E3FF00] sm:h-9 sm:w-9 dark:border-white/15 dark:bg-white/8 dark:text-white dark:hover:border-[#E3FF00]/50 dark:hover:bg-white/15 dark:hover:text-[#E3FF00]"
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
