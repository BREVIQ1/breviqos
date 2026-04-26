import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Eye, Pencil } from 'lucide-react';

export default function MarkdownEditor({
  value = '',
  onChange,
  placeholder = 'Write with **Markdown** support...',
  className = '',
}) {
  const [preview, setPreview] = useState(false);

  return (
    <div className={`flex flex-col border border-border-2 rounded-lg overflow-hidden ${className}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-surface-2 border-b border-border">
        <span className="text-xs text-text-muted font-medium">
          {preview ? 'Preview' : 'Markdown'}
        </span>
        <button
          type="button"
          onClick={() => setPreview((p) => !p)}
          className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary transition-colors px-2 py-1 rounded hover:bg-surface"
        >
          {preview ? (
            <>
              <Pencil size={12} /> Edit
            </>
          ) : (
            <>
              <Eye size={12} /> Preview
            </>
          )}
        </button>
      </div>

      {/* Content area */}
      {preview ? (
        <div className="min-h-[160px] p-4 bg-surface prose prose-invert prose-sm max-w-none">
          {value ? (
            <ReactMarkdown
              components={{
                h1: ({ children }) => <h1 className="text-text-primary font-bold text-lg mb-2">{children}</h1>,
                h2: ({ children }) => <h2 className="text-text-primary font-semibold text-base mb-2">{children}</h2>,
                h3: ({ children }) => <h3 className="text-text-primary font-medium mb-1">{children}</h3>,
                p: ({ children }) => <p className="text-text-secondary text-sm mb-2 leading-relaxed">{children}</p>,
                ul: ({ children }) => <ul className="list-disc list-inside text-text-secondary text-sm mb-2 space-y-0.5">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal list-inside text-text-secondary text-sm mb-2 space-y-0.5">{children}</ol>,
                li: ({ children }) => <li className="text-text-secondary">{children}</li>,
                code: ({ inline, children }) =>
                  inline ? (
                    <code className="px-1 py-0.5 bg-surface-2 border border-border text-accent font-mono text-xs rounded">
                      {children}
                    </code>
                  ) : (
                    <pre className="bg-surface-2 border border-border rounded-lg p-3 overflow-auto mb-2">
                      <code className="text-text-primary font-mono text-xs">{children}</code>
                    </pre>
                  ),
                strong: ({ children }) => <strong className="text-text-primary font-semibold">{children}</strong>,
                em: ({ children }) => <em className="text-text-secondary italic">{children}</em>,
                a: ({ href, children }) => (
                  <a href={href} className="text-accent hover:text-accent-hover underline" target="_blank" rel="noreferrer">
                    {children}
                  </a>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="border-l-2 border-accent pl-3 italic text-text-muted text-sm mb-2">
                    {children}
                  </blockquote>
                ),
              }}
            >
              {value}
            </ReactMarkdown>
          ) : (
            <p className="text-text-muted text-sm italic">Nothing to preview.</p>
          )}
        </div>
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          rows={8}
          className="w-full bg-surface text-text-primary placeholder-text-muted text-sm p-4 resize-y focus:outline-none font-mono leading-relaxed"
        />
      )}
    </div>
  );
}
