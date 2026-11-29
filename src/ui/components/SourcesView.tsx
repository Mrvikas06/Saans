import { KNOWLEDGE_BASE_CHUNKS } from '../../data/kb';
import type { TranslationDict } from '../i18n/types';
import { BookOpen } from './Icons';

interface SourcesViewProps {
  dict: TranslationDict;
}

export function SourcesView({ dict }: SourcesViewProps) {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">{dict.sources.heading}</h1>
        <p className="mt-1 text-base text-[var(--saans-text-secondary)]">
          {dict.sources.subheading}
        </p>
      </header>

      <ul className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {KNOWLEDGE_BASE_CHUNKS.map((chunk) => (
          <li key={chunk.id} className="saans-card flex flex-col justify-between p-5">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--saans-accent)]">
                    <BookOpen size={16} aria-hidden="true" />
                    {chunk.sourceName} · {dict.sources.publishedLabel} {chunk.publishedYear}
                  </span>
                  <h2 className="text-lg font-bold">{chunk.title}</h2>
                  <p className="text-xs text-[var(--saans-text-muted)]">{chunk.section}</p>
                </div>
                <a
                  href={chunk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="saans-control inline-flex min-h-[40px] shrink-0 items-center border border-[var(--saans-border)] bg-[var(--saans-teal-50)] px-3.5 text-xs font-semibold text-[var(--saans-accent)] underline"
                >
                  {dict.sources.openSource}
                </a>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--saans-text-secondary)]">
                {chunk.content}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
