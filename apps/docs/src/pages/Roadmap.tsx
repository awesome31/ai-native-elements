import { Table } from "../components/Doc";

const s = (label: string) => <span className="status">{label}</span>;

export function Roadmap() {
  return (
    <>
      <h1>Roadmap</h1>
      <p className="lead">Where the library is going. Every component is designed against the same spec before it's built.</p>

      <h2>v0.1: Foundation</h2>
      <Table
        head={["Status", "Item", "What it is"]}
        rows={[
          [s("✅ done"), <code>AIProvider</code>, "Adapter, cache and defaults for a subtree"],
          [s("✅ done"), "Adapters", "Endpoint, mock, OpenAI-compatible, Anthropic"],
          [s("✅ done"), <code>useAIAction</code>, "Headless engine: lifecycle, streaming, abort, cache, prefetch, apply / undo"],
          [s("✅ done"), <code>AIButton</code>, "Intent button with preview, edit, regenerate, discard, undo, prefetch, fallback"],
          [s("✅ done"), "Docs site", "This site"],
        ]}
      />

      <h2>v0.2: Text</h2>
      <Table
        head={["Status", "Component", "What it is"]}
        rows={[
          [s("💭 idea"), <code>AITextarea / AIInput</code>, "Rewrite / shorten / tone of its own value; ghost-text completion"],
          [s("💭 idea"), <code>AISummary</code>, "Summarizes a target on view, cites sources, flags itself stale"],
          [s("💭 idea"), <code>AIExplain</code>, "Hover or select anything and get a plain-language explanation"],
          [s("💭 idea"), <code>AITranslate</code>, "Translates its children in place, toggle back to the original"],
          [s("💭 idea"), <code>AISelectionMenu</code>, "Floating menu on text selection"],
        ]}
      />

      <h2>v0.3: Forms & data</h2>
      <Table
        head={["Status", "Component", "What it is"]}
        rows={[
          [s("💭 idea"), <code>AIForm</code>, "Paste anything and it fills the fields, schema-validated with a per-field diff"],
          [s("💭 idea"), <code>AISelect / AICombobox</code>, "Type what you mean and it ranks or proposes options"],
          [s("💭 idea"), <code>AITable</code>, "Natural-language filter and sort, AI-computed columns"],
          [s("💭 idea"), <code>AIChart</code>, "A sentence becomes a chart spec"],
        ]}
      />

      <h2>v0.4: Actions & agents</h2>
      <Table
        head={["Status", "Component", "What it is"]}
        rows={[
          [s("💭 idea"), <code>AIActionButton</code>, "Plan → confirm → execute with tools, progress and undo"],
          [s("💭 idea"), <code>AISuggestedActions</code>, "Context-adaptive buttons: the model proposes the next best actions and their labels"],
          [s("💭 idea"), <code>AICommandBar</code>, "⌘K with natural language mapped to your registered actions"],
        ]}
      />

      <h2>v0.5: Media & input</h2>
      <Table
        head={["Status", "Component", "What it is"]}
        rows={[
          [s("💭 idea"), <code>AIImage</code>, "Generates its own alt text and caption"],
          [s("💭 idea"), <code>AIDropzone</code>, "Drop files; it classifies them and extracts structured data"],
          [s("💭 idea"), <code>AIVoiceButton</code>, "Hold to speak: speech becomes an intent, then an action"],
        ]}
      />

      <h2>Infrastructure</h2>
      <ul>
        <li>Structured output via Standard Schema (Zod / Valibot / ArkType)</li>
        <li>
          <code>stale</code> state when the context changes after generation
        </li>
        <li>Token and cost budgets, rate limiting</li>
        <li>Devtools panel for inspecting requests, latency and cost</li>
        <li>
          <code>@ai-native-elements/server</code> route helpers
        </li>
        <li>On-device adapter (browser built-in AI / WebGPU)</li>
        <li>React Native and Web Components renderers</li>
        <li>i18n for built-in labels, plus npm release automation</li>
      </ul>
    </>
  );
}
