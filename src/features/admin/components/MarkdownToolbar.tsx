import type { RefObject } from 'react';
import {
  Bold,
  FileText,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  Quote,
} from 'lucide-react';

const STORY_OUTLINE_TEMPLATE = `## Opening Scene

Set the moment, place, and feeling that stayed with you.

## What Happened

Walk through the turning points, details, and honest reflections.

## Takeaway

Close with what changed, stayed, or still lingers.`;

interface MarkdownToolbarProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
}

type FormatAction =
  | 'h2'
  | 'h3'
  | 'bold'
  | 'italic'
  | 'quote'
  | 'bullet'
  | 'link';

export function MarkdownToolbar({
  textareaRef,
  value,
  onChange,
  disabled = false,
}: MarkdownToolbarProps) {
  const applyFormat = (action: FormatAction) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : value.length;
    const end = el ? el.selectionEnd : value.length;
    const selected = value.slice(start, end);
    const before = value.slice(0, start);
    const after = value.slice(end);

    let replacement = '';
    let nextSelStart = start;
    let nextSelEnd = end;

    const needsLeadingNewline = before.length > 0 && !before.endsWith('\n');
    const linePrefix = needsLeadingNewline ? '\n' : '';

    switch (action) {
      case 'h2': {
        const text = selected || 'Heading';
        replacement = `${linePrefix}## ${text}`;
        nextSelStart = start + linePrefix.length + 3;
        nextSelEnd = nextSelStart + text.length;
        break;
      }
      case 'h3': {
        const text = selected || 'Subheading';
        replacement = `${linePrefix}### ${text}`;
        nextSelStart = start + linePrefix.length + 4;
        nextSelEnd = nextSelStart + text.length;
        break;
      }
      case 'bold': {
        const text = selected || 'bold text';
        replacement = `**${text}**`;
        nextSelStart = start + 2;
        nextSelEnd = nextSelStart + text.length;
        break;
      }
      case 'italic': {
        const text = selected || 'italic text';
        replacement = `*${text}*`;
        nextSelStart = start + 1;
        nextSelEnd = nextSelStart + text.length;
        break;
      }
      case 'quote': {
        const text = selected || 'Quoted thought';
        replacement = `${linePrefix}> ${text.replace(/\n/g, '\n> ')}`;
        nextSelStart = start + linePrefix.length + 2;
        nextSelEnd = start + replacement.length;
        break;
      }
      case 'bullet': {
        const text = selected || 'List item';
        const lines = text.split('\n').map((line) => (line.startsWith('- ') ? line : `- ${line}`));
        replacement = `${linePrefix}${lines.join('\n')}`;
        nextSelStart = start + linePrefix.length + 2;
        nextSelEnd = start + replacement.length;
        break;
      }
      case 'link': {
        const text = selected || 'link text';
        const url = 'https://';
        replacement = `[${text}](${url})`;
        nextSelStart = start + text.length + 3;
        nextSelEnd = nextSelStart + url.length;
        break;
      }
    }

    const nextValue = `${before}${replacement}${after}`;
    onChange(nextValue);

    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextSelStart, nextSelEnd);
    });
  };

  const insertStoryOutline = () => {
    const trimmed = value.trim();
    const nextValue = trimmed
      ? `${value.replace(/\s*$/, '')}\n\n${STORY_OUTLINE_TEMPLATE}`
      : STORY_OUTLINE_TEMPLATE;
    onChange(nextValue);

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const targetPos = nextValue.length;
      el.setSelectionRange(targetPos, targetPos);
    });
  };

  const buttons: { action: FormatAction; label: string; icon: typeof Bold; text?: string }[] = [
    { action: 'h2', label: 'Heading 2', icon: Heading2, text: 'H2' },
    { action: 'h3', label: 'Heading 3', icon: Heading3, text: 'H3' },
    { action: 'bold', label: 'Bold', icon: Bold },
    { action: 'italic', label: 'Italic', icon: Italic },
    { action: 'quote', label: 'Blockquote', icon: Quote },
    { action: 'bullet', label: 'Bullet List', icon: List },
    { action: 'link', label: 'Link', icon: Link2 },
  ];

  return (
    <div
      role="toolbar"
      aria-label="Markdown formatting toolbar"
      className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-t-lg border border-b-0 border-[var(--border)] bg-[var(--bg-subtle)]"
    >
      <div className="flex flex-wrap items-center gap-0.5">
        {buttons.map(({ action, label, icon: Icon, text }) => (
          <button
            key={action}
            type="button"
            disabled={disabled}
            title={label}
            aria-label={label}
            onClick={() => applyFormat(action)}
            className="inline-flex items-center justify-center gap-1 min-w-[30px] h-7 px-2 text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface)] border border-transparent hover:border-[var(--border)] rounded-md transition-colors cursor-pointer disabled:opacity-40"
          >
            {text ? (
              <span className="font-semibold tracking-tight">{text}</span>
            ) : (
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={insertStoryOutline}
        title="Insert 3-section starter outline"
        className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg)] border border-[var(--border)] rounded-md transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
      >
        <FileText className="w-3 h-3" aria-hidden="true" />
        <span>Insert Outline</span>
      </button>
    </div>
  );
}
