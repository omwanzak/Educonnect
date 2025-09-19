export function Header() {
  return (
    <header className="header px-6 py-4 shadow-sm">
      <h1 className="text-xl font-semibold">EduFam Teacher Dashboard</h1>
    </header>
  );
}

export function Card({ title, children }) {
  return (
    <div className="card p-6">
      {title ? <h3 className="text-lg font-medium text-slate-900 mb-4">{title}</h3> : null}
      {children}
    </div>
  );
}
