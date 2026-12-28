import { useEffect, useState, type ComponentType } from "react";
import { AIProvider } from "@ai-native-elements/react";
import { demoAdapter } from "./demo/adapter";
import { Introduction } from "./pages/Introduction";
import { GettingStarted } from "./pages/GettingStarted";
import { Concepts } from "./pages/Concepts";
import { Adapters } from "./pages/Adapters";
import { AIButtonPage } from "./pages/AIButtonPage";
import { UseAIActionPage } from "./pages/UseAIActionPage";
import { Theming } from "./pages/Theming";
import { Roadmap } from "./pages/Roadmap";

interface Route {
  path: string;
  title: string;
  component: ComponentType;
  badge?: string;
}

const sections: { title: string; routes: Route[] }[] = [
  {
    title: "Overview",
    routes: [
      { path: "", title: "Introduction", component: Introduction },
      { path: "getting-started", title: "Getting started", component: GettingStarted },
      { path: "concepts", title: "Core concepts", component: Concepts },
      { path: "adapters", title: "Adapters", component: Adapters },
      { path: "theming", title: "Theming", component: Theming },
    ],
  },
  {
    title: "Components",
    routes: [{ path: "button", title: "AIButton", component: AIButtonPage, badge: "new" }],
  },
  {
    title: "Hooks",
    routes: [{ path: "use-ai-action", title: "useAIAction", component: UseAIActionPage }],
  },
  {
    title: "Project",
    routes: [{ path: "roadmap", title: "Roadmap", component: Roadmap }],
  },
];

const routes = sections.flatMap((s) => s.routes);

function currentPath() {
  return window.location.hash.replace(/^#\/?/, "").split("#")[0] ?? "";
}

type Theme = "system" | "light" | "dark";

export function App() {
  const [path, setPath] = useState(currentPath);
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem("ane-theme") as Theme) ?? "system");
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    const onHash = () => {
      setPath(currentPath());
      setNavOpen(false);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("ane-dark", theme === "dark");
    root.classList.toggle("ane-light", theme === "light");
    localStorage.setItem("ane-theme", theme);
  }, [theme]);

  const route = routes.find((r) => r.path === path) ?? routes[0]!;
  const index = routes.indexOf(route);
  const prev = routes[index - 1];
  const next = routes[index + 1];
  const Page = route.component;

  useEffect(() => {
    document.title = route.path ? `${route.title} · ai-native-elements` : "ai-native-elements";
  }, [route]);

  return (
    <AIProvider adapter={demoAdapter}>
      <div className="layout">
        <header className="topbar">
          <button className="nav-toggle" aria-label="Toggle navigation" onClick={() => setNavOpen((o) => !o)}>
            ☰
          </button>
          <a href="#/" className="brand">
            <span className="brand__mark">✦</span> ai-native-elements
          </a>
          <span className="version">v0.1 · pre-alpha</span>
          <div className="topbar__spacer" />
          <select
            className="theme-select"
            value={theme}
            onChange={(e) => setTheme(e.target.value as Theme)}
            aria-label="Color theme"
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <a className="topbar__link" href="https://github.com/awesome31/ai-native-elements" target="_blank" rel="noreferrer">
            GitHub
          </a>
        </header>

        <nav className={`sidebar ${navOpen ? "is-open" : ""}`} aria-label="Documentation">
          {sections.map((section) => (
            <div key={section.title} className="sidebar__section">
              <div className="sidebar__title">{section.title}</div>
              {section.routes.map((r) => (
                <a
                  key={r.path}
                  href={`#/${r.path}`}
                  className={`sidebar__link ${r === route ? "is-active" : ""}`}
                  aria-current={r === route ? "page" : undefined}
                >
                  {r.title}
                  {r.badge ? <span className="sidebar__badge">{r.badge}</span> : null}
                </a>
              ))}
            </div>
          ))}
        </nav>

        <main className="content">
          <article className="prose">
            <Page />
          </article>
          <footer className="pager">
            {prev ? (
              <a href={`#/${prev.path}`} className="pager__link">
                <small>Previous</small>
                {prev.title}
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={`#/${next.path}`} className="pager__link pager__link--next">
                <small>Next</small>
                {next.title}
              </a>
            ) : null}
          </footer>
        </main>
      </div>
    </AIProvider>
  );
}
