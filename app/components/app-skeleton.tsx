import { Skeleton } from "@heroui/react";

interface AppSkeletonProps {
  className?: string;
}

/**
 * Thin wrapper over HeroUI's Skeleton so all loading placeholders share one
 * import and default styling. Use `className` to shape each placeholder
 * (height/width/rounding) to match the final content.
 */
export default function AppSkeleton({ className = "" }: AppSkeletonProps) {
  return <Skeleton className={`rounded-lg ${className}`} />;
}

/** A KPI-card-shaped placeholder. `compact` matches the short dashboard cards; `progress` matches cards with a target line. */
export function StatCardSkeleton({ compact = false, progress = false }: { compact?: boolean; progress?: boolean }) {
  const height = compact ? "h-[3.25rem]" : progress ? "h-[7.25rem]" : "h-24";
  return <AppSkeleton className={`${height} rounded-xl`} />;
}

/** A chart-card-shaped placeholder. */
export function ChartSkeleton({ height = "h-72" }: { height?: string }) {
  return <AppSkeleton className={`${height} rounded-xl`} />;
}

/** Card grid used by flagship, draft, and similar lists. */
export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading">
      {Array.from({ length: count }).map((_, index) => (
        <AppSkeleton key={index} className="h-48 rounded-xl" />
      ))}
    </div>
  );
}

/** Title, step bar, and fields for a form that is still loading its record. */
export function FormPageSkeleton() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Loading form">
      <AppSkeleton className="h-16 rounded-xl" />
      <AppSkeleton className="h-24 rounded-xl" />
      <div className="grid grid-cols-1 gap-5 rounded-xl border border-(--separator) p-6 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <AppSkeleton key={index} className="h-14" />
        ))}
      </div>
    </div>
  );
}

/** A row of N skeleton table cells (used inside a table body while loading). */
export function TableRowSkeleton({ columns }: { columns: number }) {
  return (
    <>
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="px-3 py-3">
          <AppSkeleton className="h-4 w-full" />
        </td>
      ))}
    </>
  );
}
