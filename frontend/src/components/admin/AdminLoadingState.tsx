interface AdminLoadingStateProps {
  label: string;
}

export default function AdminLoadingState({ label }: AdminLoadingStateProps) {
  return (
    <div className="py-16 text-center text-muted" role="status">
      <svg className="mx-auto h-8 w-8 animate-spin text-primary" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      <p className="mt-3 text-xs font-bold uppercase tracking-label">{label}</p>
    </div>
  );
}
