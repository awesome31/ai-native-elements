# @ai-native-elements/react

AI-native UI elements for React: components that take an **intent**, stream a **proposal**, and keep the **human in control**.

> Pre-alpha. APIs may change.

```bash
npm install @ai-native-elements/react
```

```tsx
import { AIProvider, AIButton, createEndpointAdapter } from "@ai-native-elements/react";
import "@ai-native-elements/react/styles.css";

const adapter = createEndpointAdapter({ url: "/api/ai" }); // your server holds the API key

export function Reply({ thread }: { thread: string }) {
  const [draft, setDraft] = useState("");
  return (
    <AIProvider adapter={adapter}>
      <textarea value={draft} onChange={(e) => setDraft(e.target.value)} />
      <AIButton
        intent="Reply politely declining, suggest next week instead"
        context={thread}
        onApply={(text) => {
          const previous = draft;
          setDraft(text);
          return () => setDraft(previous); // enables Undo
        }}
      >
        Draft a reply
      </AIButton>
    </AIProvider>
  );
}
```

## What's inside

- **`AIButton`**: streams a proposal, with accept / edit / regenerate / discard, undo, prefetch on hover, stop, error retry, a no-model fallback, and accessible states.
- **`useAIAction`**: the headless engine behind it, for fully custom UI.
- **`AIProvider`**: supplies the adapter, a shared result cache, and a default system prompt.
- **Adapters**: `createEndpointAdapter` (recommended), `createMockAdapter`, `createOpenAICompatibleAdapter`, `createAnthropicAdapter`, or your own (`{ name, generate }`).

Full documentation and the roadmap: https://github.com/awesome31/ai-native-elements

MIT
