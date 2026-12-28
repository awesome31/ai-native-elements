# ai-native-elements

**UI components where a model is part of how they behave, not an add-on.**

Most "AI components" are ordinary components with a sparkle icon. You still write the fetch call, the loading state, the streaming, the error handling, the accept/undo flow, and the caching yourself, every time. `ai-native-elements` builds those into the element.

```tsx
<AIButton
  intent="Reply politely declining, suggest next week instead"
  context={() => thread.text}
  onApply={(reply) => setDraft(reply)}
>
  Draft reply
</AIButton>
```

You state **what** the button should do. The element handles the model call, streaming, preview, accept / regenerate / discard, undo, caching, cancellation, fallback and accessibility.

> Status: **pre-alpha.** v0.1 (`AIButton`) is implemented; APIs may still change. Planned npm packages: `@ai-native-elements/*`.

---

## Core design

### 1. What makes an element "AI-native"

Every component in the library uses the same structure:

| Layer | Question it answers | Shared API |
|---|---|---|
| **Intent** | What should happen? | `intent="…"`, plain language |
| **Context** | What can the model see? | `context={string \| () => string \| Promise<string>}` |
| **Output** | What shape is the result? | text now; typed `schema` (Standard Schema: Zod, Valibot…) for structured elements |
| **Adapter** | Which model, and where does it run? | `<AIProvider adapter={…}>` or an `adapter` prop |
| **Lifecycle** | What is it doing right now? | one shared state machine, exposed via `data-state` and hooks |
| **Human control** | Who has the final say? | preview → accept / regenerate / discard → undo |
| **Trigger & cost** | When does it call the model? | explicit triggers, prefetch on request, content-hash cache |
| **Fallback** | What if there is no model? | the element still works without AI, or says clearly that it can't |
| **Accessibility** | Can everyone use it? | `aria-busy`, polite live regions, keyboard stop/accept/discard |
| **Signals** | Did the AI help? | events for accepted / edited / regenerated / discarded / undone, ready for evals |

### 2. Principles

1. **Intent over handlers.** Describe the outcome, not the plumbing.
2. **The human commits.** By default AI output is a *proposal*. Nothing is applied silently, and anything applied can be undone.
3. **No surprise model calls.** Every call has an explicit trigger (click, visible, idle, hover-prefetch). Results are cached by intent + context hash.
4. **Bring your own model.** Elements only know the `AIAdapter` interface. Keys stay on your server, and the endpoint adapter is the recommended production path.
5. **Headless first, styled second.** Each component is a hook (`useAIAction`, …) plus a component on top of it, plus optional CSS built on custom properties. You can use any of the three layers on its own.
6. **Works without AI.** Every element has a fallback.
7. **Streaming is first-class.** Partial output renders progressively and stays accessible.
8. **Typed when it matters.** Structured elements (forms, tables, selects) validate model output against a schema before showing it.

### 3. One shared lifecycle

All elements share a single state machine, so styling, testing and analytics work the same way everywhere:

```
           run()                 first token              done
  idle ──────────▶ thinking ──────────────▶ streaming ──────────▶ review
   ▲                  │  stop()                │ stop()             │ apply()        discard()
   │◀─────────────────┴────────────────────────┘                    ├──────────▶ applied ──(undo / timeout)──▶ idle
   │                                                                └──────────────────────────────────────────▶ idle
   │◀──── retry ──── error ◀──── (any failure)
```

`stale` (planned): the context changed after a result was produced, so the result is flagged instead of being re-run silently.

### 4. The adapter contract

```ts
interface AIAdapter {
  name: string;
  generate(
    request: { intent: string; context?: string; system?: string; element?: string; metadata?: Record<string, unknown> },
    options: { signal: AbortSignal; onToken?: (token: string) => void },
  ): Promise<string>;
}
```

Built-in adapters:

| Adapter | Use for |
|---|---|
| `createEndpointAdapter({ url })` | **Production.** POSTs to your backend, which holds the keys. Accepts streamed text, SSE or JSON. |
| `createMockAdapter()` | Building UI, docs and tests with no network or key. |
| `createOpenAICompatibleAdapter()` | OpenAI, Ollama, vLLM, OpenRouter, LM Studio… |
| `createAnthropicAdapter()` | Claude via the Messages API (or a proxy). |
| *planned* `createBrowserAIAdapter()` | On-device models (browser built-in AI / WebGPU). |

Provider adapters refuse to send an API key from the browser unless you pass `dangerouslyAllowBrowser: true`.

### 5. Package architecture

```
@ai-native-elements/core            framework-agnostic: types, adapters, cache, job runner, state machine
@ai-native-elements/react           AIProvider, hooks, components, styles.css
@ai-native-elements/server          (planned) route helpers: Next.js / Hono / Express → any model
@ai-native-elements/react-native    (planned) same hooks, native primitives
@ai-native-elements/elements        (planned) Web Components for any framework / plain HTML
```

For v0.1, `core` lives inside the React package under `src/core` and is split out once a second renderer exists.

### 6. Repository layout

```
packages/react     the library (tsup build, Vitest + Testing Library)
apps/docs          documentation site with live, interactive demos
```

---

## Roadmap

Legend: ✅ done · 🚧 in progress · 📐 designed · 💭 idea

### v0.1: Foundation

| | Item | What it is |
|---|---|---|
| ✅ | `AIProvider` | Supplies the adapter, defaults and cache to every element below it |
| ✅ | Adapters | endpoint, mock, OpenAI-compatible, Anthropic |
| ✅ | `useAIAction` | Headless hook: the lifecycle, streaming, abort, cache, prefetch, apply / undo |
| ✅ | **`AIButton`** | Intent button: streams a proposal, preview with accept / regenerate / discard, undo, prefetch on hover, stop, fallback |
| ✅ | Docs site | Concepts, adapters, component pages with live demos and API tables |

### v0.2: Text

| | Component | What it is |
|---|---|---|
| 💭 | `AITextarea` / `AIInput` | Rewrite, shorten or change the tone of the field's own value; inline ghost-text completion (Tab to accept) |
| 💭 | `AISummary` | Summarizes a target element on view, cites the source lines, flags itself stale when the source changes |
| 💭 | `AIExplain` | Hover or select anything and get a plain-language explanation in a popover |
| 💭 | `AITranslate` | Translates its children in place, with a toggle back to the original |
| 💭 | `AISelectionMenu` | Floating menu on text selection (explain, rewrite, translate, or a custom prompt) |

### v0.3: Forms & data

| | Component | What it is |
|---|---|---|
| 💭 | `AIForm` | Paste an email, PDF or text dump and it fills the fields, validated against a schema, showing a diff of each field before you accept |
| 💭 | `AISelect` / `AICombobox` | Type what you mean ("something for a rainy weekend") and it ranks the options or proposes a new one |
| 💭 | `AITable` | Natural-language filter and sort, AI-computed columns, and explanations of each row |
| 💭 | `AIChart` | "Revenue by month, last year vs this year" becomes a chart spec, rendered with your charting library |
| 💭 | `AIValidation` | Semantic validation ("this address looks incomplete") alongside regular validation |

### v0.4: Actions & agents

| | Component | What it is |
|---|---|---|
| 💭 | `AIActionButton` | Plans a multi-step task, shows the plan, asks for confirmation, runs it with progress, then offers undo. Tools are defined by you. |
| 💭 | `AISuggestedActions` | Adaptive buttons: the next best actions for the current context ("Fix 3 issues", "Summarize") |
| 💭 | `AICommandBar` | ⌘K with natural language that maps to your app's registered actions |
| 💭 | `AISearch` | Semantic search over the page or your data, with highlighted answers |

### v0.5: Media & input

| | Component | What it is |
|---|---|---|
| 💭 | `AIImage` | Generates its own alt text and caption; optional "describe this" |
| 💭 | `AIDropzone` | Drop files; it classifies them and extracts structured data |
| 💭 | `AIVoiceButton` | Hold to speak, turns speech into intent, then into an action or text |

### Infrastructure (runs alongside the versions above)

| | Item |
|---|---|
| 💭 | Structured output via Standard Schema (Zod / Valibot / ArkType) |
| 💭 | `stale` state and context-change detection |
| 💭 | Feedback and eval hooks: `onSignal` with accepted / edited / discarded / undone |
| 💭 | Token / cost budgets and rate limiting per provider |
| 💭 | Devtools panel: inspect every request, its context, latency and cost |
| 💭 | `@ai-native-elements/server` route helpers |
| 💭 | On-device adapter (browser built-in AI / WebGPU) |
| 💭 | React Native and Web Components renderers |
| 💭 | i18n for all built-in labels |
| 💭 | npm publishing: changesets, provenance, CI |

---

## Component spec template

Each new component is designed against this checklist before any code is written:

- **Intent**: what the user wants done, in one sentence
- **Context**: what the model sees, and what it must *never* see
- **Output**: text or schema; where it goes
- **Trigger**: click, visible, idle, hover-prefetch, or an explicit call
- **States**: which lifecycle states it uses, plus any extra ones
- **Human control**: preview? confirm? undo? edit before accept?
- **Fallback**: behaviour with no adapter, offline, or after an error
- **Accessibility**: announcements, focus management, keyboard
- **Signals**: which feedback events it emits

## Development

```bash
pnpm install
pnpm dev        # docs site with live demos → http://localhost:5173
pnpm test       # library tests
pnpm build      # build library + docs
```
