import type { ReactNode } from "react";

interface PublicPageHeaderProps {
  badgeIcon?: ReactNode;
  badgeText: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}

export function PublicPageHeader({
  badgeIcon,
  badgeText,
  title,
  subtitle,
  actions,
}: PublicPageHeaderProps) {
  return (
    <section className="relative overflow-hidden border-b border-border bg-muted/30 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary mb-5">
          {badgeIcon}
          <span>{badgeText}</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground max-w-4xl mx-auto leading-tight">
          {title}
        </h1>

        <p className="mt-5 text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          {subtitle}
        </p>

        {actions ? (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {actions}
          </div>
        ) : null}
      </div>
    </section>
  );
}
