export function Spinner() {
  return <div className="spinner" role="status" aria-label="Carregando" />;
}

export function LoadingState({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-muted" style={{ padding: 24 }}>
      <Spinner />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="empty-state">
      <p style={{ fontWeight: 600, marginBottom: 4 }}>{title}</p>
      {description && <p className="text-sm">{description}</p>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return <div className="error-banner">{message}</div>;
}

export function SuccessBanner({ message }: { message: string }) {
  return <div className="success-banner">{message}</div>;
}
