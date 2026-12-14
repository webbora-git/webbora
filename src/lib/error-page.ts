export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root { --bg: oklch(0.975 0.004 85); --fg: oklch(0.2 0.006 70); --muted: oklch(0.45 0.01 70); --line: oklch(0.85 0.006 70); --btn: oklch(0.2 0.006 70); --on-btn: oklch(0.98 0.004 85); color-scheme: light dark; }
      @media (prefers-color-scheme: dark) { :root { --bg: oklch(0.175 0.006 70); --fg: oklch(0.95 0.006 85); --muted: oklch(0.72 0.015 75); --line: oklch(0.35 0.008 70); --btn: oklch(0.95 0.006 85); --on-btn: oklch(0.2 0.006 70); } }
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--fg); display: grid; place-items: center; min-height: 100vh; margin: 0; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: var(--muted); margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.5rem 1rem; border-radius: 0.375rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: var(--btn); color: var(--on-btn); }
      .secondary { background: transparent; color: var(--fg); border-color: var(--line); }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our side. Refresh the page, or go back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
