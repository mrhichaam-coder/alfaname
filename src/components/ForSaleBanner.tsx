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
          className="group inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/12 bg-white/[0.04] px-2.5 text-xs font-medium text-white/90 transition-colors hover:border-[#E3FF00]/70 hover:bg-[#E3FF00] hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E3FF00]"
        >
          <span className="font-mono tracking-tight">{domain}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#E3FF00] transition-colors group-hover:text-black">
            Buy
          </span>
          <ArrowUpRight className="h-3 w-3 text-white/40 transition-colors group-hover:text-black" />
        </a>
      ))}
    </div>
  );
}

export function ForSaleBanner() {
  return (
    <aside
      aria-label="Premium domains for sale"
      className="relative z-20 flex h-9 w-full items-center gap-2 border-b border-white/10 bg-[#0A0A0A] px-3 sm:h-10 sm:gap-3 sm:px-6 lg:px-8"
    >
      <div className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#E3FF00] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black sm:gap-1.5 sm:py-1">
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
