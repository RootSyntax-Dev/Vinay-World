import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CinematicFrame, EDITORIAL_EASE, MetadataLine } from './EditorialPrimitives';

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
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
      className={`group h-full ${className}`}
    >
      <Link
        to={to}
        className="flex flex-col h-full rounded-xl bg-[var(--bg-subtle)]/60 border border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] transition-colors duration-200 overflow-hidden"
      >
        {imageUrl && (
          <div className="border-b border-[var(--border)] overflow-hidden">
            <CinematicFrame
              src={imageUrl}
              alt={imageAlt ?? title}
              aspectClass={aspectClass}
              className="!rounded-none"
              imgClassName="group-hover:scale-[1.03]"
            />
          </div>
        )}
        <div className="flex-1 p-5 space-y-2">
          <MetadataLine items={meta} />
          <h3
            className={`font-display font-medium leading-snug tracking-[-0.015em] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors duration-200 ${headingClassName}`}
          >
            {title}
          </h3>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>
        </div>
      </Link>
    </motion.div>
  );
}
