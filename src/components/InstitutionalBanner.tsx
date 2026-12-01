interface InstitutionalBannerProps {
  title: string;
  subtitle: string;
}

export function InstitutionalBanner({ title, subtitle }: InstitutionalBannerProps) {
  return (
    <section className="bg-[#17274F] text-white border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-14">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          {title}
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      </div>
    </section>
  );
}
