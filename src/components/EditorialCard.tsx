import { Link } from 'react-router-dom';
import { CinematicFrame, MetadataLine } from './EditorialPrimitives';

export interface EditorialCardProps {
  to: string;
  title: string;
  description: string;
  meta: (string | undefined | null)[];
  imageUrl?: string;
  imageAlt?: string;
  aspectClass?: string;
  className?: string;
  headingClassName?: string;
}

export function EditorialCard({
  to,
  title,
  description,
  meta,
  imageUrl,
  imageAlt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  headingClassName = 'text-2xl',
}: EditorialCardProps) {
  return (
    <Link to={to} className={`group block space-y-4 ${className}`}>
      {imageUrl && (
        <CinematicFrame
          src={imageUrl}
          alt={imageAlt ?? title}
          aspectClass={aspectClass}
          imgClassName="group-hover:scale-[1.03]"
        />
      )}
      <div className="space-y-2">
        <MetadataLine items={meta} />
        <h3
          className={`font-display font-medium leading-snug tracking-[-0.015em] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors ${headingClassName}`}
        >
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>
      </div>
    </Link>
  );
}
