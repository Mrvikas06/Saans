# ADR 003: Grounded RAG Safety Guardrails and Deterministic Template Fallback

## Status

Accepted

## Context

Air quality guidance intersects directly with respiratory health (children, elderly, asthma) and can be targeted by prompt injection or off-topic abuse. Unconstrained chat responses risk unsafe medical advice, hallucinated citations, or runaway API costs.

## Decision

Saans implements a layered GenAI defense and fallback pipeline in `src/ai/`:

- **Curated KB (`src/data/kb/`)**: WHO AQG 2021, CPCB NAQI, CAQM GRAP Stages I–IV, US EPA indoor air cleaners/DIY boxes, and Drexel/EPA indoor plants evidence stored with canonical URLs and sections.
- **Bilingual Retrieval (`src/ai/retriever.ts`)**: Word-level TF/tag scoring with Hindi-to-English synonym expansion and query coverage thresholds (`coverageRatio >= 0.34`). Queries lacking KB support trigger an explicit `"I'm not sure"` (`unsupported_query`) response with zero citations.
- **Pre-LLM Guardrails (`src/ai/sanitizer.ts`)**: Blocks prompt injection (including XML tag breakouts), escalates emergency red-flag symptoms (chest pain, bluish lips, rest dyspnea) to immediate care / 112, refuses diagnosis or inhaler dosing (`medical_boundary`), and refuses off-topic queries before any LLM call occurs.
- **Untrusted Delimiters & Output Validation (`src/ai/outputValidator.ts`)**: User text and retrieved chunks are isolated in `<user_query untrusted="true">` and `<kb_chunks untrusted="true">` blocks; outputs are schema-validated and cross-checked against allowed `chunkId`s.
- **Tiered Models & Template Fallback (`src/ai/llmClient.ts`, `src/ai/planTemplates.ts`, `src/services/budgetTracker.ts`)**: Routine daily plans use `llmSmallModel`; complex chat uses `llmLargeModel`; daily per-actor USD/request caps prevent abuse; failures or missing keys degrade seamlessly to bilingual deterministic templates.

## Consequences

- 100% pass rate and 0% citation hallucination rate across our 36-case AI evaluation suite (`tests/eval/runEval.test.ts`), even with `LLM_PROVIDER=none`.
