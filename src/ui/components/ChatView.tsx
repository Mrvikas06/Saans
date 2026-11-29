import { useState, type FormEvent } from 'react';
import type {
  AqiSnapshot,
  ChatResponse,
  CitationRef,
  HouseholdProfile,
  Language,
} from '../../domain/schemas';
import { useSpeech } from '../hooks/useSpeech';
import type { TranslationDict } from '../i18n/types';
import { MicIcon, SpeakerIcon } from './Icons';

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
}

export function ChatView({ dict, language, profile, aqi, isOffline }: ChatViewProps) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);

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
              // Ignore partial frame.
            }
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : language === 'hi' ? 'कनेक्शन त्रुटि' : 'Connection error';
      setErrorMsg(msg);
      setTurns((prev) => prev.filter((t) => t.id !== assistantTurnId));
    } finally {
      setIsStreaming(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuestion(input);
  }

  function handleMicClick() {
    if (isListening) {
      stopListening();
      return;
    }
    startListening(language, (transcript) => {
      setInput(transcript);
    });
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

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">{dict.chat.heading}</h1>
        <p className="mt-1 text-sm text-[var(--saans-text-muted)]">{dict.chat.subheading}</p>
      </header>

      {isOffline && (
        <p
          role="status"
          className="rounded-xl border border-amber-500/60 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950/60 dark:text-amber-100"
        >
          {dict.offline.offlineBanner}
        </p>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick air quality questions">
        {dict.chat.quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isStreaming}
            onClick={() => void submitQuestion(prompt)}
            className="min-h-[44px] rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-2 text-left text-xs font-medium hover:bg-[var(--saans-surface-alt)] sm:text-sm"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div
        aria-live="polite"
        aria-relevant="additions text"
        className="space-y-3 rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-4 min-h-[240px]"
      >
        {turns.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--saans-text-muted)]">
            {dict.chat.placeholder}
          </p>
        ) : (
          turns.map((turn) => {
            const isUser = turn.role === 'user';
            const isEmergency = turn.guardrailTriggered === 'emergency_escalation';
            return (
              <article
                key={turn.id}
                className={`rounded-xl p-3.5 text-sm sm:text-base ${
                  isUser
                    ? 'ml-6 bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                    : isEmergency
                      ? 'mr-2 border border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-950 dark:text-rose-100'
                      : 'mr-2 border border-[var(--saans-border)] bg-[var(--saans-surface-alt)]'
                }`}
              >
                {!isUser &&
                  (turn.uncertain ||
                    (turn.guardrailTriggered && turn.guardrailTriggered !== 'none')) && (
                    <p className="mb-1.5 text-xs font-bold uppercase tracking-wide opacity-80">
                      {turn.uncertain ? dict.chat.uncertainBadge : dict.chat.guardrailBadge}
                    </p>
                  )}

                <p className="whitespace-pre-wrap leading-relaxed">
                  {turn.text || (isStreaming ? dict.chat.thinking : '')}
                </p>

                {!isUser && turn.text && (
                  <div className="mt-3 space-y-2 border-t border-[var(--saans-border)]/70 pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSpeakTurn(turn)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface)] px-2.5 py-1 text-xs font-semibold hover:opacity-90"
                      >
                        <SpeakerIcon className="h-4 w-4" />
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
                      <div className="text-xs">
                        <span className="font-semibold text-[var(--saans-text-muted)]">
                          {dict.chat.sourcesPrefix}:{' '}
                        </span>
                        <ul className="mt-1 flex flex-wrap gap-1.5">
                          {turn.citations.map((cite) => (
                            <li key={cite.chunkId}>
                              <a
                                href={cite.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block rounded border border-[var(--saans-border)] bg-[var(--saans-surface)] px-2 py-0.5 underline hover:opacity-85"
                              >
                                {cite.sourceName}
                              </a>
                            </li>
                          ))}
                        </ul>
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
          className="rounded-lg border border-red-400 bg-red-50 p-2.5 text-sm text-red-900 dark:bg-red-950 dark:text-red-100"
        >
          {errorMsg}
        </p>
      )}

      <form onSubmit={handleFormSubmit} className="flex flex-wrap gap-2">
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
          className="min-h-[48px] min-w-[200px] flex-1 rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3.5 py-2 text-base"
        />

        <button
          type="button"
          onClick={handleMicClick}
          aria-pressed={isListening}
          aria-label={isListening ? dict.chat.voiceStop : dict.chat.voiceStart}
          className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border px-3 text-sm font-semibold ${
            isListening
              ? 'border-rose-600 bg-rose-600 text-white'
              : 'border-[var(--saans-border)] bg-[var(--saans-surface-alt)]'
          }`}
        >
          <MicIcon className="h-5 w-5" />
          <span className="ml-1.5 hidden sm:inline">
            {isListening ? dict.chat.voiceStop : dict.chat.voiceStart}
          </span>
        </button>

        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          className="min-h-[48px] rounded-xl bg-[var(--saans-accent)] px-5 py-2 text-base font-semibold text-[var(--saans-accent-fg)] hover:bg-[var(--saans-accent-hover)] disabled:opacity-50"
        >
          {dict.chat.send}
        </button>
      </form>
    </div>
  );
}
