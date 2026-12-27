import { Check, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { parseInlineMarkdown, parseMarkdownBlocks } from '../../utils/chatLogic';

interface MarkdownMessageProps {
  text: string;
  streaming?: boolean;
}

function CodeBlock({ language, content }: { language: string; content: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="my-3 overflow-hidden rounded-xl border"
      style={{
        backgroundColor: 'var(--bg-code)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div
        className="flex items-center justify-between border-b px-3.5 py-2 text-xs"
        style={{
          borderColor: 'rgba(226, 232, 228, 0.08)',
          color: '#A6B0AA',
        }}
      >
        <span className="font-mono">{language || 'code'}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors hover:text-white cursor-pointer"
          style={{ color: copied ? '#3ED598' : '#C5CEC9' }}
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              Copy code
            </>
          )}
        </button>
      </div>
      <pre className="nexa-scrollbar overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-[#E7ECE9]">
        <code>{content}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const tokens = parseInlineMarkdown(text);
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (tok.type === 'bold') {
      return (
        <strong key={key} className="font-semibold" style={{ color: 'var(--text-primary)' }}>
          {tok.value}
        </strong>
      );
    }
    if (tok.type === 'italic') {
      return (
        <em key={key} className="italic">
          {tok.value}
        </em>
      );
    }
    if (tok.type === 'code') {
      return (
        <code
          key={key}
          className="rounded-md px-1.5 py-0.5 font-mono text-[0.88em]"
          style={{
            backgroundColor: 'var(--bg-surface-hover)',
            color: 'var(--accent-brass)',
          }}
        >
          {tok.value}
        </code>
      );
    }
    if (tok.type === 'link') {
      return (
        <a
          key={key}
          href={tok.href}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-1 underline-offset-2 transition-opacity hover:opacity-80"
          style={{ color: 'var(--accent-brass)' }}
        >
          {tok.label}
        </a>
      );
    }
    return <span key={key}>{tok.value}</span>;
  });
}

export function MarkdownMessage({ text, streaming = false }: MarkdownMessageProps) {
  const blocks = parseMarkdownBlocks(text);

  if (blocks.length === 0) {
    return streaming ? <span className="nexa-stream-cursor" aria-hidden="true" /> : null;
  }

  return (
    <div
      className="space-y-3 text-[15px] leading-[1.7]"
      style={{ color: 'var(--text-primary)' }}
    >
      {blocks.map((block, idx) => {
        const isLast = idx === blocks.length - 1;
        const cursor = streaming && isLast ? (
          <span className="nexa-stream-cursor" aria-hidden="true" />
        ) : null;

        if (block.type === 'code') {
          return (
            <div key={idx}>
              <CodeBlock language={block.language} content={block.content} />
              {cursor}
            </div>
          );
        }

        if (block.type === 'heading') {
          const sizes: Record<1 | 2 | 3 | 4, string> = {
            1: 'text-xl font-semibold pt-2',
            2: 'text-lg font-semibold pt-1.5',
            3: 'text-base font-semibold pt-1',
            4: 'text-[15px] font-semibold',
          };
          const Tag = `h${block.level}` as 'h1' | 'h2' | 'h3' | 'h4';
          return (
            <Tag key={idx} className={sizes[block.level]} style={{ color: 'var(--text-primary)' }}>
              {renderInline(block.text, `h-${idx}`)}
              {cursor}
            </Tag>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc space-y-1.5 pl-5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  {renderInline(item, `ul-${idx}-${itemIdx}`)}
                  {isLast && itemIdx === block.items.length - 1 ? cursor : null}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} className="list-decimal space-y-1.5 pl-5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  {renderInline(item, `ol-${idx}-${itemIdx}`)}
                  {isLast && itemIdx === block.items.length - 1 ? cursor : null}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="rounded-xl border px-4 py-2.5 text-[14.5px] italic"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
              }}
            >
              {block.lines.map((line, lIdx) => (
                <p key={lIdx}>{renderInline(line, `bq-${idx}-${lIdx}`)}</p>
              ))}
              {cursor}
            </blockquote>
          );
        }

        if (block.type === 'hr') {
          return (
            <hr
              key={idx}
              className="my-4"
              style={{ borderColor: 'var(--border-subtle)' }}
            />
          );
        }

        const lines = block.text.split('\n');
        return (
          <p key={idx} className="whitespace-pre-wrap">
            {lines.map((line, lIdx) => (
              <span key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInline(line, `p-${idx}-${lIdx}`)}
              </span>
            ))}
            {cursor}
          </p>
        );
      })}
    </div>
  );
}
