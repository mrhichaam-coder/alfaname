import { ArrowUpRight, Tag } from 'lucide-react';

export const FOR_SALE_DOMAINS: readonly string[] = [
  'RVSZ.COM',
  'Tloq.com',
  'HSX.net',
  'izvd.com',
  'Iwxb.com',
  'Mofle.com',
  'Supato.com',
  'AiCompatible.com',
  'AcceptGame.com',
  'ZQGU.com',
  'SaveReview.com',
  'Hetof.com',
  'TopTecnology.com',
  'HealthAnalytica.com',
  'MouseHost.com',
  'ColdRealty.com',
  'BestSymbol.com',
  'InnovateMagazine.com',
  'CatchMachine.com',
  'GeniusMirror.com',
  'ObjectKnowledge.com',
  'InstantDebt.com',
  'BankingEnergy.com',
  'AiResolving.com',
  'RobotEffect.com',
  'PerformRegistry.com',
  'trendwomen.com',
  'CatchDiet.com',
  'TrendCopy.com',
  'VitalVehicle.com',
  'DatingMoment.com',
  'ValidHosting.com',
  'tohod.com',
  'Robotics.tax',
  'RoboticBlend.com',
  'LiteEarn.com',
  'ScanToon.com',
];

function DomainListGroup({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div
      aria-hidden={duplicate || undefined}
      className="flex shrink-0 items-center gap-3 pr-3"
    >
      {FOR_SALE_DOMAINS.map((domain) => (
        <a
          key={`${domain}-${duplicate ? 'dup' : 'main'}`}
          href={`https://${domain.toLowerCase()}`}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={duplicate ? -1 : undefined}
          title={`Buy ${domain}`}
          aria-label={duplicate ? undefined : `Buy ${domain}`}
          className="group inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-neutral-300 bg-white px-2.5 text-xs font-medium text-neutral-900 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-white/12 dark:bg-white/[0.04] dark:text-white/90 dark:hover:border-[#E3FF00]/70 dark:hover:bg-[#E3FF00] dark:hover:text-black dark:focus-visible:outline-[#E3FF00]"
        >
          <span className="font-mono tracking-tight">{domain}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-600 transition-colors group-hover:text-black dark:text-[#E3FF00]">
            Buy
          </span>
          <ArrowUpRight className="h-3 w-3 text-neutral-400 transition-colors group-hover:text-black dark:text-white/40" />
        </a>
      ))}
    </div>
  );
}

export function ForSaleBanner() {
  return (
    <aside
      aria-label="Premium domains for sale"
      className="relative z-20 flex h-9 w-full items-center gap-2 border-b border-neutral-200 bg-neutral-100 px-3 transition-colors sm:h-10 sm:gap-3 sm:px-6 lg:px-8 dark:border-white/10 dark:bg-[#0A0A0A]"
    >
      <div className="inline-flex shrink-0 items-center gap-1 rounded-md bg-black px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E3FF00] sm:gap-1.5 sm:py-1 dark:bg-[#E3FF00] dark:text-black">
        <Tag className="h-3 w-3" aria-hidden="true" />
        <span>For Sale</span>
      </div>

      <div className="nf-marquee-mask min-w-0 flex-1 py-0.5">
        <div className="nf-marquee-track-rtl items-center">
          <DomainListGroup />
          <DomainListGroup duplicate />
        </div>
      </div>
    </aside>
  );
}
