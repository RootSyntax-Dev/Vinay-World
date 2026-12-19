import { EditorialEmptyState } from '@/components/PublicPagePrimitives';

export function NotFoundPage() {
  return (
    <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-24">
      <EditorialEmptyState
        label="404"
        title="Page not found"
        description="This path does not match a published page in Vinay.World."
        actionLabel="Return Home"
        actionTo="/"
      />
    </section>
  );
}
