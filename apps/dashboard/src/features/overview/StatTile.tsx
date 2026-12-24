interface Props {
  label: string;
  value: string | number;
  /** Adds a mark and a note when the number needs attention. */
  attention?: string | null;
}

export function StatTile({ label, value, attention }: Props) {
  return (
    <div className="rounded-xl bg-surface px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold">{value}</span>
        {attention && (
          <span className="text-xs">
            <span aria-hidden className="text-critical">
              ●
            </span>{' '}
            {attention}
          </span>
        )}
      </p>
    </div>
  );
}
