// Consistent editorial page header: serif title + optional subtitle/count and a
// right-aligned action. Used across index pages for a cohesive Xperience look.
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="border-border flex flex-wrap items-end justify-between gap-4 border-b pb-5">
      <div>
        <h1 className="xp-serif text-3xl font-medium tracking-tight">
          <span className="xp-page-title">{title}</span>
        </h1>
        {subtitle && <p className="text-muted-foreground mt-1.5 text-sm">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
