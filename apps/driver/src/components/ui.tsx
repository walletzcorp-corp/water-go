import { ENTREGA_STATUS_LABELS, ENTREGA_STATUS_TONES, StatusPill } from "@watergo/mobile-ui";

export { Screen, Card, PrimaryButton, EmptyState, ErrorBanner, SuccessBanner, SectionTitle, Skeleton } from "@watergo/mobile-ui";

export function StatusBadge({ status }: { status: string }) {
  return <StatusPill label={ENTREGA_STATUS_LABELS[status] ?? status} tone={ENTREGA_STATUS_TONES[status]} />;
}
