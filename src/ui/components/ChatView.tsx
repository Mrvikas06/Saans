import { useEffect, useState, type FormEvent } from 'react';
import { getAqiBandMeta } from '../../domain/aqi';
import { getKbChunkById } from '../../data/kb';
import type {
  AqiSnapshot,
  ChatResponse,
  CitationRef,
  HouseholdProfile,
  Language,
} from '../../domain/schemas';
import { useSpeech } from '../hooks/useSpeech';
import type { TranslationDict } from '../i18n/types';
import { AqiCategoryIcon, BookOpen, Microphone, PaperPlaneTilt, SpeakerHigh, Stop } from './Icons';
import { SheetModal } from './Primitives';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: CitationRef[];
  uncertain?: boolean;
  guardrailTriggered?: ChatResponse['guardrailTriggered'];
  disclaimer?: string;
}

interface ChatViewProps {
  dict: TranslationDict;
  language: Language;
  profile: HouseholdProfile;
  aqi: AqiSnapshot | null;
  isOffline: boolean;
  initialPrompt?: string;
  onConsumedInitialPrompt?: () => void;
}

export function ChatView({
  dict,
  language,
  profile,
  aqi,
  isOffline,
  initialPrompt,
  onConsumedInitialPrompt,
}: ChatViewProps) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<CitationRef | null>(null);

  const {
    isListening,
    isSpeaking,
    voiceUnsupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useSpeech();

  async function submitQuestion(rawQuestion: string) {
    const query = rawQuestion.trim();
    if (!query || isStreaming) return;
    setErrorMsg('');

    const userTurnId = `u-${Date.now()}`;
    const assistantTurnId = `a-${Date.now() + 1}`;

    setTurns((prev) => [
      ...prev,
      { id: userTurnId, role: 'user', text: query },
      { id: assistantTurnId, role: 'assistant', text: '' },
    ]);
    setInput('');
    setIsStreaming(true);

    try {
      const historyPayload = turns.slice(-4).map((t) => ({
        role: t.role,
        content: t.text.slice(0, 800),
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          language,
          profile,
          aqiSnapshot: aqi,
          history: historyPayload,
        }),
      });

      if (!res.ok || !res.body) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? `HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let currentEvent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            try {
              if (currentEvent === 'token') {
                const payload = JSON.parse(jsonStr) as { text: string };
                setTurns((prev) =>
                  prev.map((t) =>
                    t.id === assistantTurnId ? { ...t, text: t.text + payload.text } : t
                  )
                );
              } else if (currentEvent === 'done') {
                const finalRes = JSON.parse(jsonStr) as ChatResponse;
                setTurns((prev) =>
                  prev.map((t) =>
                    t.id === assistantTurnId
                      ? {
                          ...t,
                          text: finalRes.answer,
                          citations: finalRes.citations,
                          uncertain: finalRes.uncertain,
                          guardrailTriggered: finalRes.guardrailTriggered,
                          disclaimer: finalRes.disclaimer,
                        }
                      : t
                  )
                );
              }
            } catch {
              // Ignore malformed partial SSE frame.
            }
          }
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Connection error');
      setTurns((prev) => prev.filter((t) => t.id !== assistantTurnId));
    } finally {
      setIsStreaming(false);
    }
  }

  useEffect(() => {
    if (initialPrompt && !isStreaming) {
      const q = initialPrompt;
      onConsumedInitialPrompt?.();
      void submitQuestion(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuestion(input);
  }

  function handleSpeakTurn(turn: ChatTurn) {
    if (isSpeaking && speakingTurnId === turn.id) {
      stopSpeaking();
      setSpeakingTurnId(null);
      return;
    }
    setSpeakingTurnId(turn.id);
    speak(turn.text, language);
  }

  const quotedChunk = activeCitation ? getKbChunkById(activeCitation.chunkId) : undefined;
  const bandMeta = aqi ? getAqiBandMeta(aqi.category) : null;
  const bandLabel = bandMeta ? (language === 'hi' ? bandMeta.labelHi : bandMeta.labelEn) : '';

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">{dict.chat.heading}</h1>
        <p className="mt-1 text-base text-[var(--saans-text-secondary)]">{dict.chat.subheading}</p>
      </header>

      {isOffline && (
        <p role="status" className="saans-warn-surface rounded-[16px] p-3.5 text-sm font-medium">
          {dict.offline.offlineBanner}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left/Main Chat Column */}
        <div className="space-y-4 lg:col-span-8">
          <div
            aria-live="polite"
            aria-relevant="additions"
            className="saans-card min-h-[340px] space-y-4 p-5 lg:min-h-[430px]"
          >
            {turns.length === 0 ? (
              <div className="flex min-h-[260px] flex-col items-center justify-center text-center lg:min-h-[360px]">
                <p className="max-w-md text-sm text-[var(--saans-text-muted)] sm:text-base">
                  {dict.chat.placeholder}
                </p>
              </div>
            ) : (
              turns.map((turn) => {
                const isUser = turn.role === 'user';
                const isEmergency = turn.guardrailTriggered === 'emergency_escalation';
                return (
                  <article
                    key={turn.id}
                    className={`rounded-[18px] p-4 ${
                      isUser
                        ? 'ml-6 bg-[var(--saans-accent)] text-[var(--saans-accent-fg)] sm:ml-14'
                        : isEmergency
                          ? 'saans-danger-surface mr-2 sm:mr-10'
                          : 'saans-card-nested mr-2 sm:mr-10'
                    }`}
                  >
                    {!isUser &&
                      (turn.uncertain ||
                        (turn.guardrailTriggered && turn.guardrailTriggered !== 'none')) && (
                        <p className="mb-2 inline-block rounded-full bg-[var(--saans-saffron)] px-3 py-0.5 text-xs font-semibold text-[var(--saans-saffron-fg)]">
                          {turn.uncertain ? dict.chat.uncertainBadge : dict.chat.guardrailBadge}
                        </p>
                      )}

                    <p className="whitespace-pre-wrap text-base leading-relaxed">
                      {turn.text || (isStreaming ? dict.chat.thinking : '')}
                    </p>

                    {!isUser && turn.text && (
                      <div className="mt-3 space-y-2 border-t border-[var(--saans-border)] pt-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleSpeakTurn(turn)}
                            className="saans-control inline-flex min-h-[38px] items-center gap-1.5 border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 text-xs font-semibold"
                          >
                            {isSpeaking && speakingTurnId === turn.id ? (
                              <Stop size={16} aria-hidden="true" />
                            ) : (
                              <SpeakerHigh size={16} aria-hidden="true" />
                            )}
                            {isSpeaking && speakingTurnId === turn.id
                              ? dict.chat.stopSpeak
                              : dict.chat.speakAnswer}
                          </button>

                          {turn.disclaimer && (
                            <span className="text-xs text-[var(--saans-text-muted)]">
                              {turn.disclaimer}
                            </span>
                          )}
                        </div>

                        {turn.citations && turn.citations.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-semibold text-[var(--saans-text-muted)]">
                              {dict.chat.sourcesPrefix}:
                            </span>
                            {turn.citations.map((cite) => (
                              <button
                                key={cite.chunkId}
                                type="button"
                                onClick={() => setActiveCitation(cite)}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--saans-border)] bg-[var(--saans-teal-50)] px-3 py-1 font-semibold text-[var(--saans-accent)] underline"
                              >
                                <BookOpen size={14} aria-hidden="true" />
                                {cite.sourceName}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>

          {voiceUnsupported && (
            <p role="status" className="text-xs text-[var(--saans-text-muted)]">
              {dict.chat.voiceUnsupported}
            </p>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="saans-danger-surface rounded-[14px] p-3 text-sm font-semibold"
            >
              {errorMsg}
            </p>
          )}

          <form
            onSubmit={handleFormSubmit}
            className="saans-card flex flex-wrap items-center gap-2 p-3"
          >
            <label htmlFor="chat-input" className="sr-only">
              {dict.chat.placeholder}
            </label>
            <input
              id="chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={dict.chat.placeholder}
              maxLength={600}
              className="min-h-[46px] min-w-[180px] flex-1 bg-transparent px-3 text-base"
            />

            <button
              type="button"
              onClick={() => {
                if (isListening) stopListening();
                else startListening(language, (t) => setInput(t));
              }}
              aria-pressed={isListening}
              aria-label={isListening ? dict.chat.voiceStop : dict.chat.voiceStart}
              className={`saans-control inline-flex min-h-[46px] min-w-[46px] items-center justify-center border border-[var(--saans-border)] px-3 text-sm font-semibold ${
                isListening ? 'bg-[#D9482F] text-white' : 'bg-[var(--saans-surface-alt)]'
              }`}
            >
              <Microphone size={20} weight="regular" aria-hidden="true" />
            </button>

            <button
              type="submit"
              disabled={isStreaming || !input.trim()}
              className="saans-control inline-flex min-h-[46px] items-center gap-1.5 bg-[var(--saans-accent)] px-5 text-base font-semibold text-[var(--saans-accent-fg)] hover:bg-[var(--saans-accent-hover)] disabled:opacity-50"
            >
              <PaperPlaneTilt size={18} weight="regular" aria-hidden="true" />
              {dict.chat.send}
            </button>
          </form>

          <p className="text-center text-xs text-[var(--saans-text-muted)]">
            {dict.chat.safetyFooter}
          </p>
        </div>

        {/* Right Desktop Sidebar: Quick Prompts & Grounding Context */}
        <aside className="space-y-4 lg:col-span-4">
          <section className="saans-card p-5">
            {aqi && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--saans-text-muted)]">
                  {aqi.location.cityName}
                  {aqi.location.wardName ? ` · ${aqi.location.wardName}` : ''}
                </span>
                <span
                  data-aqi-band={aqi.category}
                  className="aqi-band-badge inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums"
                >
                  <AqiCategoryIcon category={aqi.category} size={14} />
                  AQI {aqi.aqi} · {bandLabel}
                </span>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2" role="group" aria-label={dict.chat.heading}>
              {dict.chat.quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => void submitQuestion(prompt)}
                  className="saans-control min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-3.5 py-2.5 text-left text-sm font-medium hover:border-[var(--saans-accent)]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </section>

          <section className="saans-card-nested p-4 text-xs leading-relaxed text-[var(--saans-text-secondary)]">
            <p className="font-semibold text-[var(--saans-text)]">{dict.today.sourcesLabel}</p>
            <p className="mt-1">WHO 2021 · India CPCB NAQI · CAQM GRAP · US EPA Indoor</p>
          </section>
        </aside>
      </div>

      {/* Cited source sheet */}
      <SheetModal
        open={activeCitation !== null}
        title={activeCitation?.sourceName ?? dict.sources.heading}
        onClose={() => setActiveCitation(null)}
        closeLabel={dict.header.close}
      >
        {activeCitation && (
          <div className="space-y-3 text-sm">
            <p className="font-semibold text-[var(--saans-text-secondary)]">
              {activeCitation.section}
            </p>
            {quotedChunk && (
              <blockquote className="saans-card-nested p-4 text-sm leading-relaxed">
                {quotedChunk.content}
              </blockquote>
            )}
            {quotedChunk && (
              <p className="text-xs text-[var(--saans-text-muted)]">
                {dict.sources.publishedLabel}: {quotedChunk.publishedYear}
              </p>
            )}
            <a
              href={activeCitation.url}
              target="_blank"
              rel="noopener noreferrer"
              className="saans-control inline-flex min-h-[44px] items-center bg-[var(--saans-accent)] px-4 text-sm font-semibold text-[var(--saans-accent-fg)]"
            >
              {dict.sources.openSource}
            </a>
          </div>
        )}
      </SheetModal>
    </div>
  );
}
