export function App() {
  return (
    <div className="min-h-screen px-4 py-8">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <main id="main-content" className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">Saans</h1>
        <p className="mt-2 text-base" style={{ color: 'var(--saans-text-muted)' }}>
          Calm, quantified winter air quality guidance for your family.
        </p>
      </main>
    </div>
  );
}
