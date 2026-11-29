import { useEffect, useState, type FormEvent } from 'react';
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
import { BookOpen, Microphone, PaperPlaneTilt, SpeakerHigh, Stop } from './Icons';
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
  aqi: AqiSnapshot;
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

  return (
    <div className="mx-auto max-w-[720px] space-y-5">
      <header>
        <h1 className="text-3xl font-bold">{dict.chat.heading}</h1>
        <p className="mt-1 text-base text-[var(--saans-text-secondary)]">{dict.chat.subheading}</p>
      </header>

      {isOffline && (
        <p
          role="status"
          className="rounded-[16px] bg-[#FBEFC2] p-3.5 text-sm font-medium text-[#6B4A00]"
        >
          {dict.offline.offlineBanner}
        </p>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label={dict.chat.heading}>
        {dict.chat.quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isStreaming}
            onClick={() => void submitQuestion(prompt)}
            className="min-h-[44px] rounded-full bg-[var(--saans-surface)] px-4 py-2 text-left text-sm font-medium shadow-sm hover:bg-[var(--saans-teal-50)]"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div
        aria-live="polite"
        aria-relevant="additions"
        className="saans-card min-h-[260px] space-y-4 p-5"
      >
        {turns.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--saans-text-muted)]">
            {dict.chat.placeholder}
          </p>
        ) : (
          turns.map((turn) => {
            const isUser = turn.role === 'user';
            const isEmergency = turn.guardrailTriggered === 'emergency_escalation';
            return (
              <article
                key={turn.id}
                className={`rounded-[16px] p-4 ${
                  isUser
                    ? 'ml-8 bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                    : isEmergency
                      ? 'mr-2 bg-[#F9C9C0] text-[#8A1F13]'
                      : 'mr-2 bg-[var(--saans-surface-alt)]'
                }`}
              >
                {!isUser &&
                  (turn.uncertain ||
                    (turn.guardrailTriggered && turn.guardrailTriggered !== 'none')) && (
                    <p className="mb-2 inline-block rounded-full bg-[var(--saans-saffron)] px-3 py-0.5 text-xs font-semibold text-[var(--saans-saffron-fg)]">
                      {turn.uncertain ? dict.chat.uncertainBadge : dict.chat.guardrailBadge}
                    </p>
                  )}

                <p className="whitespace-pre-wrap text-base leading-relaxed sm:text-lg">
                  {turn.text || (isStreaming ? dict.chat.thinking : '')}
                </p>

                {!isUser && turn.text && (
                  <div className="mt-3 space-y-2 border-t border-[var(--saans-border)] pt-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSpeakTurn(turn)}
                        className="saans-control inline-flex min-h-[40px] items-center gap-1.5 bg-[var(--saans-surface)] px-3 text-xs font-semibold shadow-sm"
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
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[var(--saans-teal-50)] px-3 py-1 font-semibold text-[var(--saans-accent)] underline"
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
          className="rounded-[14px] bg-[#F9C9C0] p-3 text-sm font-semibold text-[#8A1F13]"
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
          className="min-h-[48px] min-w-[200px] flex-1 bg-transparent px-3 text-base"
        />

        <button
          type="button"
          onClick={() => {
            if (isListening) stopListening();
            else startListening(language, (t) => setInput(t));
          }}
          aria-pressed={isListening}
          aria-label={isListening ? dict.chat.voiceStop : dict.chat.voiceStart}
          className={`saans-control inline-flex min-h-[48px] min-w-[48px] items-center justify-center px-3 text-sm font-semibold ${
            isListening ? 'bg-[#D9482F] text-white' : 'bg-[var(--saans-surface-alt)]'
          }`}
        >
          <Microphone size={20} weight="regular" aria-hidden="true" />
        </button>

        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          className="saans-control inline-flex min-h-[48px] items-center gap-1.5 bg-[var(--saans-accent)] px-5 text-base font-semibold text-[var(--saans-accent-fg)] hover:bg-[var(--saans-accent-hover)] disabled:opacity-50"
        >
          <PaperPlaneTilt size={18} weight="regular" aria-hidden="true" />
          {dict.chat.send}
        </button>
      </form>

      <p className="text-center text-xs text-[var(--saans-text-muted)]">{dict.chat.safetyFooter}</p>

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
