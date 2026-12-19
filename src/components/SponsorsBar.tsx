interface SponsorItem {
  name: string;
  href: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  wrapperClass: string;
  imgClass: string;
}

const SPONSORS: SponsorItem[] = [
  {
    name: 'GoDaddy',
    href: 'https://www.godaddy.com/',
    src: '/assets/aistudio/images_033fb830.png',
    alt: 'GoDaddy',
    width: 738,
    height: 414,
    wrapperClass:
      'inline-flex h-7 shrink-0 items-center overflow-hidden rounded transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00A4A6]',
    imgClass:
      'h-14 w-auto max-w-none object-contain mix-blend-multiply dark:mix-blend-lighten dark:invert dark:hue-rotate-180',
  },
  {
    name: 'NameBio',
    href: 'https://namebio.com/',
    src: '/assets/aistudio/images__7__c2cba8eb.jpg',
    alt: 'NameBio',
    width: 300,
    height: 130,
    wrapperClass:
      'inline-flex h-7 shrink-0 items-center overflow-hidden rounded transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3FA99A]',
    imgClass:
      'h-12 w-auto max-w-none object-contain mix-blend-multiply dark:mix-blend-lighten dark:invert dark:hue-rotate-180',
  },
  {
    name: 'Whois',
    href: 'https://www.whois.com/',
    src: '/assets/aistudio/og_6fe4804a.png',
    alt: 'Whois — Identity for everyone',
    width: 1200,
    height: 630,
    wrapperClass:
      'inline-flex h-8 shrink-0 items-center overflow-hidden rounded transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F59E0B]',
    imgClass:
      'h-16 w-auto max-w-none object-contain mix-blend-multiply dark:mix-blend-lighten dark:invert dark:hue-rotate-180',
  },
  {
    name: 'DropCatch',
    href: 'https://www.dropcatch.com/',
    src: '/assets/aistudio/HZdO6NHboAAPsA5_32841a13.png',
    alt: 'DropCatch',
    width: 1600,
    height: 310,
    wrapperClass:
      'inline-flex h-7 shrink-0 items-center rounded transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8102E]',
    imgClass: 'h-[22px] w-auto object-contain',
  },
];

function SponsorGroup({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div
      aria-hidden={duplicate || undefined}
      className="flex shrink-0 items-center gap-14 pr-14"
    >
      {SPONSORS.map((sponsor) => (
        <a
          key={`${sponsor.name}-${duplicate ? 'dup' : 'main'}`}
          href={sponsor.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={duplicate ? undefined : sponsor.name}
          title={sponsor.name}
          tabIndex={duplicate ? -1 : undefined}
          className={sponsor.wrapperClass}
        >
          <img
            src={sponsor.src}
            alt={duplicate ? '' : sponsor.alt}
            width={sponsor.width}
            height={sponsor.height}
            loading="lazy"
            className={sponsor.imgClass}
          />
        </a>
      ))}
    </div>
  );
}

export function SponsorsBar() {
  return (
    <section
      aria-label="Domain partners"
      className="mt-8 border-y border-neutral-200 py-5 dark:border-[#262626]"
    >
      <div className="nf-marquee-mask w-full py-1">
        <div className="nf-marquee-track items-center">
          <SponsorGroup />
          <SponsorGroup duplicate />
          <SponsorGroup duplicate />
          <SponsorGroup duplicate />
        </div>
      </div>
    </section>
  );
}
