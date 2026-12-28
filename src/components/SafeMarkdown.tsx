import ReactMarkdown from 'react-markdown';
import { isValidHttpsUrl } from '@/lib/validators';

export function SafeMarkdown({
  content,
  className = '',
}: {
  content: string;
  className?: string;
}) {
  return (
    <div
      className={`space-y-5 text-[16px] sm:text-[17px] leading-[1.75] text-[var(--text-secondary)] max-w-[68ch] ${className}`}
    >
      <ReactMarkdown
        allowedElements={[
          'p',
          'h2',
          'h3',
          'h4',
          'blockquote',
          'ul',
          'ol',
          'li',
          'strong',
          'em',
          'code',
          'pre',
          'a',
          'hr',
        ]}
        components={{
          h2: ({ children }) => (
            <h2 className="pt-6 font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="pt-4 font-display text-2xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="pt-2 font-sans text-base font-semibold text-[var(--text)]">
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="leading-[1.75]">{children}</p>,
          blockquote: ({ children }) => (
            <blockquote className="my-8 py-6 border-y border-[var(--border)] font-display italic text-2xl sm:text-3xl leading-snug text-[var(--text)]">
              {children}
            </blockquote>
          ),
          ul: ({ children }) => <ul className="list-disc pl-6 space-y-2">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-6 space-y-2">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-[var(--text)]">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          code: ({ children }) => (
            <code className="font-mono text-[0.88em] px-1.5 py-0.5 bg-[var(--surface)] text-[var(--text)]">
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre className="p-4 overflow-x-auto bg-[var(--surface)] border border-[var(--border)] font-mono text-xs leading-relaxed text-[var(--text)]">
              {children}
            </pre>
          ),
          hr: () => <hr className="my-8 border-0 border-t border-[var(--border)]" />,
          a: ({ href, children }) => {
            if (!href || !isValidHttpsUrl(href)) {
              return <span>{children}</span>;
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-[var(--accent)] hover:text-[var(--accent)] transition-colors"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
