import { useState, type ReactNode } from "react";

export function Code({ children, lang = "tsx" }: { children: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  const code = children.replace(/^\n/, "").replace(/\s+$/, "");
  return (
    <div className="code">
      <div className="code__bar">
        <span>{lang}</span>
        <button
          className="code__copy"
          onClick={() => {
            void navigator.clipboard?.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function Demo({
  title,
  description,
  children,
  code,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  code?: string;
}) {
  const [showCode, setShowCode] = useState(false);
  return (
    <section className="demo">
      <div className="demo__head">
        <div>
          <h3 className="demo__title">{title}</h3>
          {description ? <p className="demo__desc">{description}</p> : null}
        </div>
        {code ? (
          <button className="demo__toggle" onClick={() => setShowCode((s) => !s)} aria-expanded={showCode}>
            {showCode ? "Hide code" : "Show code"}
          </button>
        ) : null}
      </div>
      <div className="demo__stage">{children}</div>
      {code && showCode ? <Code>{code}</Code> : null}
    </section>
  );
}

export interface PropRow {
  name: string;
  type: string;
  default?: string;
  description: ReactNode;
}

export function PropsTable({ rows }: { rows: PropRow[] }) {
  return (
    <div className="table-wrap">
      <table className="props">
        <thead>
          <tr>
            <th>Prop</th>
            <th>Type</th>
            <th>Default</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <td>
                <code>{row.name}</code>
              </td>
              <td>
                <code className="type">{row.type}</code>
              </td>
              <td>{row.default ? <code>{row.default}</code> : "—"}</td>
              <td>{row.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="table-wrap">
      <table className="props">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Callout({ kind = "info", children }: { kind?: "info" | "warn" | "tip"; children: ReactNode }) {
  return <div className={`callout callout--${kind}`}>{children}</div>;
}
