import { KNOWLEDGE_BASE_CHUNKS, type KbChunk } from '../data/kb';
import type { CitationRef } from '../domain/schemas';
import { TtlCache } from '../services/cache';

const HINDI_SYNONYMS: Record<string, string[]> = {
  बच्चे: ['children', 'kids'],
  बच्चों: ['children', 'kids'],
  बच्चा: ['children', 'kids'],
  बुजुर्ग: ['elderly'],
  बाहर: ['outside', 'outdoor'],
  खेल: ['play', 'exercise'],
  खेलना: ['play', 'exercise'],
  खेलें: ['play', 'exercise'],
  शाम: ['afternoon', 'evening', '4pm'],
  सुबह: ['morning', 'inversion'],
  दोपहर: ['afternoon', '4pm'],
  सैर: ['walk', 'exercise'],
  व्यायाम: ['exercise', 'walk'],
  खिड़की: ['window', 'ventilation'],
  खिड़कियां: ['window', 'ventilation'],
  खिड़कियाँ: ['window', 'ventilation'],
  खोलें: ['open', 'ventilation'],
  बंद: ['seal', 'ban'],
  पौधे: ['plants', 'myth'],
  पौधा: ['plants', 'myth'],
  मास्क: ['mask', 'n95'],
  लकड़ी: ['wood', 'burn', 'biomass'],
  अंगीठी: ['angithi', 'wood', 'coal', 'burn', 'carbon', 'monoxide'],
  कोयला: ['coal', 'burn', 'heater'],
  आग: ['burn', 'wood', 'coal'],
  हीटर: ['heater', 'electric'],
  खाना: ['cooking', 'lpg', 'induction'],
  चूल्हा: ['biomass', 'cooking', 'wood'],
  प्यूरीफायर: ['purifier', 'hepa', 'cadr'],
  फिल्टर: ['filter', 'purifier', 'diy'],
  फ़िल्टर: ['filter', 'purifier', 'diy'],
  अस्थमा: ['asthma', 'sensitive', 'wheezing'],
  सांस: ['breathing', 'asthma', 'wheezing'],
  डॉक्टर: ['doctor', 'emergency'],
  सीने: ['chest', 'emergency'],
  मेट्रो: ['metro', 'commute'],
  कार: ['car', 'commute'],
  स्कूल: ['school', 'grap'],
  झाड़ू: ['sweep', 'broom', 'mop'],
  पोछा: ['mop', 'wet', 'dust'],
  धूपबत्ती: ['incense', 'agarbatti'],
  अगरबत्ती: ['incense', 'agarbatti'],
  क्यों: ['why', 'guideline'],
  हवा: ['air', 'aqi', 'pm25'],
  प्रदूषण: ['pollution', 'aqi', 'pm25'],
  धुआं: ['smoke', 'smog', 'pm25'],
  धुंध: ['smog', 'inversion', 'pm25'],
  घर: ['indoor', 'home'],
  साफ: ['clean', 'purifier'],
};

const STOPWORDS = new Set([
  'the',
  'is',
  'at',
  'in',
  'on',
  'for',
  'to',
  'a',
  'an',
  'and',
  'or',
  'of',
  'my',
  'me',
  'i',
  'can',
  'should',
  'what',
  'when',
  'how',
  'it',
  'okay',
  'ok',
  'are',
  'do',
  'does',
  'will',
  'would',
  'tell',
  'about',
  'give',
  'use',
  'using',
  'make',
  'good',
  'bad',
  'best',
  'safe',
  'क्या',
  'हैं',
  'है',
  'में',
  'को',
  'का',
  'की',
  'के',
  'से',
  'पर',
  'आज',
  'मैं',
  'मेरा',
  'मेरी',
  'मेरे',
  'सकते',
  'सकता',
  'सकती',
  'चाहिए',
  'करें',
  'करते',
  'करना',
  'होता',
  'होती',
  'अंदर',
  'अगर',
]);

function stemToken(tok: string): string {
  if (tok.length > 4 && tok.endsWith('ing')) return tok.slice(0, -3);
  if (tok.length > 4 && tok.endsWith('ers')) return tok.slice(0, -1);
  if (tok.length > 4 && tok.endsWith('s') && !tok.endsWith('ss')) return tok.slice(0, -1);
  return tok;
}

export function tokenizeQuery(raw: string): string[] {
  const cleaned = raw
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOPWORDS.has(tok));

  const expanded = new Set<string>();
  for (const tok of cleaned) {
    const mapped = HINDI_SYNONYMS[tok];
    if (mapped) {
      for (const eng of mapped) {
        expanded.add(eng);
      }
      continue;
    }
    expanded.add(tok);
    const stemmed = stemToken(tok);
    if (stemmed.length >= 3) {
      expanded.add(stemmed);
    }
    if (tok === 'pm25' || tok === 'pm2.5' || tok === 'pm') {
      expanded.add('pm25');
    }
    if (tok === '4pm' || tok === '3pm' || tok === '2pm' || tok === '5pm') {
      expanded.add('afternoon');
      expanded.add('4pm');
    }
  }
  return [...expanded];
}

export interface RetrievedChunk {
  chunk: KbChunk;
  score: number;
  matchedTerms: number;
  coverageRatio: number;
  citationRef: CitationRef;
}

export interface RetrievalResult {
  items: RetrievedChunk[];
  topScore: number;
  topCoverage: number;
  cacheHit: boolean;
}

export class KnowledgeRetriever {
  private readonly cache: TtlCache<RetrievedChunk[]>;

  constructor(
    private readonly chunks: readonly KbChunk[] = KNOWLEDGE_BASE_CHUNKS,
    cacheTtlMs: number = 1_800_000
  ) {
    this.cache = new TtlCache<RetrievedChunk[]>(cacheTtlMs, 300);
  }

  retrieve(query: string, topK: number = 4): RetrievalResult {
    const normalizedKey = `${query.trim().toLowerCase()}::${topK}`;
    const cached = this.cache.get(normalizedKey);
    if (cached) {
      return {
        items: cached,
        topScore: cached[0]?.score ?? 0,
        topCoverage: cached[0]?.coverageRatio ?? 0,
        cacheHit: true,
      };
    }

    const rawQueryWords = query
      .normalize('NFC')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((tok) => tok.length >= 2 && !STOPWORDS.has(tok));

    const queryTokens = tokenizeQuery(query);
    if (queryTokens.length === 0) {
      return { items: [], topScore: 0, topCoverage: 0, cacheHit: false };
    }

    const scored: RetrievedChunk[] = [];
    for (const chunk of this.chunks) {
      const titleLower = chunk.title.toLowerCase();
      const contentLower = chunk.content.toLowerCase();
      const tagsLower = chunk.tags.map((t) => t.toLowerCase());

      let score = 0;
      let matchedTerms = 0;
      for (const token of queryTokens) {
        let hit = false;
        if (tagsLower.some((tag) => tag === token || tag.includes(token))) {
          score += 2.4;
          hit = true;
        }
        if (titleLower.includes(token)) {
          score += 1.5;
          hit = true;
        }
        if (contentLower.includes(token)) {
          score += 0.8;
          hit = true;
        }
        if (hit) matchedTerms++;
      }

      if (score > 0) {
        const denom = Math.max(1, rawQueryWords.length);
        const coverageRatio = Math.min(1, Math.round((matchedTerms / denom) * 100) / 100);
        scored.push({
          chunk,
          score: Math.round(score * 100) / 100,
          matchedTerms,
          coverageRatio,
          citationRef: {
            chunkId: chunk.id,
            sourceName: chunk.sourceName,
            section: chunk.section,
            url: chunk.url,
          },
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    const items = scored.slice(0, topK);
    this.cache.set(normalizedKey, items);

    return {
      items,
      topScore: items[0]?.score ?? 0,
      topCoverage: items[0]?.coverageRatio ?? 0,
      cacheHit: false,
    };
  }

  getCitationById(chunkId: string): CitationRef | undefined {
    const chunk = this.chunks.find((c) => c.id === chunkId);
    if (!chunk) return undefined;
    return {
      chunkId: chunk.id,
      sourceName: chunk.sourceName,
      section: chunk.section,
      url: chunk.url,
    };
  }
}
