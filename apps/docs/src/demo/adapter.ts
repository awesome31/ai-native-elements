import { createMockAdapter, type AIRequest } from "@ai-native-elements/react";

/**
 * The docs run entirely on a mock adapter — no API key, no network.
 * Responses are scripted by intent so the demos feel real.
 */
function respond(req: AIRequest): string {
  const intent = req.intent.toLowerCase();
  const ctx = req.context ?? "";

  if (intent.includes("declin")) {
    return [
      "Hi Maya,",
      "",
      "Thanks so much for the invite — Thursday doesn't work for me unfortunately. Could we look at sometime next week instead? Tuesday or Wednesday afternoon would be ideal.",
      "",
      "Best,",
      "Sam",
    ].join("\n");
  }
  if (intent.includes("accept")) {
    return "Hi Maya,\n\nThursday at 3pm works perfectly — see you then! I'll bring the Q3 numbers.\n\nBest,\nSam";
  }
  if (intent.includes("friendl")) {
    return "Hey team! 👋 Quick heads-up: the deploy is moving to Friday so we have a little more time to polish things. Thanks for all the hard work — you're the best!";
  }
  if (intent.includes("formal")) {
    return "Dear team, please note that the deployment has been rescheduled to Friday to allow additional time for quality assurance. Thank you for your continued diligence.";
  }
  if (intent.includes("grammar") || intent.includes("fix")) {
    return ctx
      .replace(/\bi\b/g, "I")
      .replace(/\bteh\b/g, "the")
      .replace(/\brecieve\b/g, "receive")
      .replace(/\btommorow\b/g, "tomorrow")
      .replace(/\bdont\b/g, "don't")
      .replace(/\s+,/g, ",")
      .replace(/^./, (c) => c.toUpperCase());
  }
  if (intent.includes("takeaway") || intent.includes("summar")) {
    return [
      "Remote teams ship faster when decisions are written down, not discussed live.",
      "Async-first doesn't mean no meetings — it means meetings are for debate, not status.",
      "The biggest cost of remote work is context loss; docs are the fix.",
    ].join("\n");
  }
  if (intent.includes("title")) {
    return "Async by Default: How Remote Teams Ship Faster";
  }
  if (intent.includes("tweet")) {
    return "Async-first ≠ no meetings. Meetings are for debate; docs are for status. Teams that write decisions down ship faster. 🧵";
  }
  return `Here's a result for “${req.intent}”.`;
}

export const demoAdapter = createMockAdapter({ respond, latency: 550, tokenDelay: 28, name: "docs-mock" });

export const slowAdapter = createMockAdapter({ respond, latency: 1800, tokenDelay: 28, name: "docs-slow" });

export const failingAdapter = createMockAdapter({
  latency: 700,
  fail: "The model is overloaded. Please try again in a moment.",
  name: "docs-failing",
});
