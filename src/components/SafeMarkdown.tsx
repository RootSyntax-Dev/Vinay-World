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
            <h2 className="mt-10 pt-6 border-t border-[var(--border)] first:mt-0 first:pt-0 first:border-t-0 font-display text-3xl sm:text-[34px] font-medium tracking-[-0.025em] leading-[1.12] text-[var(--text)]">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="pt-5 font-display text-2xl font-medium tracking-[-0.02em] leading-[1.15] text-[var(--text)]">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="pt-3 font-sans text-base font-semibold tracking-[-0.01em] text-[var(--text)]">
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="leading-[1.8]">{children}</p>,
          blockquote: ({ children }) => (
            <blockquote className="my-8 pl-6 pr-5 py-5 border-l-2 border-[var(--accent)] bg-[var(--bg-subtle)]/70 rounded-r-xl font-display italic text-xl sm:text-2xl leading-snug text-[var(--text)]">
              {children}
            </blockquote>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-6 space-y-2 marker:text-[var(--accent)]">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-6 space-y-2 marker:text-[var(--accent)] marker:font-mono marker:text-sm">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-[1.75] pl-1">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-[var(--text)]">{children}</strong>
          ),
          em: ({ children }) => <em className="italic text-[var(--text)]/90">{children}</em>,
          code: ({ children }) => (
            <code className="font-mono text-[0.86em] px-1.5 py-0.5 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text)]">
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre className="p-4 sm:p-5 overflow-x-auto rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] font-mono text-xs leading-relaxed text-[var(--text)]">
              {children}
            </pre>
          ),
          hr: () => <hr className="my-10 border-0 border-t border-[var(--border)]" />,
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
