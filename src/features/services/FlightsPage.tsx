import { EmptyState, PageHeader } from '@/components/ui';

export function FlightsPage() {
  return (
    <main>
      <PageHeader eyebrow="Services" title="Flights" />
      <EmptyState
        title="Flights are coming soon"
        message="Flight search and booking are not available yet. No flight provider has been contacted."
      />
    </main>
  );
}
