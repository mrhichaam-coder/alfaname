interface DomainSkeletonsProps {
  count: number;
}

export function DomainSkeletons({ count }: DomainSkeletonsProps) {
  const skeletonCount = Math.min(count, 12);
  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      aria-busy="true"
      aria-label="Generating domain names"
    >
      {Array.from({ length: skeletonCount }).map((_, idx) => (
        <div
          key={idx}
          className="flex min-h-[272px] flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#0D0D0D]"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="nf-skeleton h-7 w-44 rounded" />
              <div className="flex shrink-0 items-center gap-1">
                <div className="nf-skeleton h-8 w-8 rounded-lg" />
                <div className="nf-skeleton h-8 w-8 rounded-lg" />
              </div>
            </div>
            <div className="nf-skeleton mt-1.5 h-3.5 w-36 rounded" />
            <div className="nf-skeleton mt-4 h-4 w-4/5 rounded" />
            <div className="nf-skeleton mt-2 h-3.5 w-full rounded" />
            <div className="nf-skeleton mt-1.5 h-3.5 w-2/3 rounded" />

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <div className="nf-skeleton h-3.5 w-20 rounded" />
                <div className="nf-skeleton mt-1.5 h-1.5 w-full rounded-full" />
              </div>
              <div>
                <div className="nf-skeleton h-3.5 w-16 rounded" />
                <div className="nf-skeleton mt-1.5 h-1.5 w-full rounded-full" />
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-2 border-t border-neutral-100 pt-3.5 dark:border-[#1F1F1F]">
            <div className="nf-skeleton h-8 w-32 rounded-md" />
            <div className="nf-skeleton h-8 w-28 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}
