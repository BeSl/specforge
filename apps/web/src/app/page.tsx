const stages = [
  { id: 1, title: "Research", desc: "Understand problem, users and constraints", status: "Done" },
  { id: 2, title: "Specification", desc: "Define requirements, design and tasks", status: "Active" },
  { id: 3, title: "Build & Test", desc: "Implement and validate in sandbox", status: "Pending" },
  { id: 4, title: "Release Prep", desc: "Prepare MR, docs and handoff", status: "Pending" }
];

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <div className="grid min-h-screen grid-cols-[260px_1fr]">
        <aside className="border-r bg-white p-6">
          <div className="mb-8">
            <div className="text-xl font-bold">SpecForge</div>
            <div className="text-sm text-slate-500">AI-first SDD control plane</div>
          </div>
          <nav className="space-y-2 text-sm">
            {["Overview", "Stages", "Specifications", "Tasks", "Sandbox", "Tests & Quality", "Repositories", "CI/CD", "Settings"].map((item) => (
              <div key={item} className={item === "Stages" ? "rounded-xl bg-blue-600 px-4 py-3 text-white" : "rounded-xl px-4 py-3 text-slate-700 hover:bg-slate-100"}>{item}</div>
            ))}
          </nav>
        </aside>
        <section className="p-6">
          <header className="mb-6 flex items-center justify-between rounded-2xl border bg-white p-4 shadow-sm">
            <div>
              <div className="text-lg font-semibold">PayFlow API</div>
              <div className="text-sm text-slate-500">branch: main · up to date</div>
            </div>
            <div className="flex gap-2">
              <button className="rounded-xl bg-blue-600 px-4 py-2 text-white">Run Sandbox</button>
              <button className="rounded-xl border px-4 py-2">Open Preview</button>
              <button className="rounded-xl border px-4 py-2">Create MR</button>
            </div>
          </header>

          <div className="mb-6 grid grid-cols-4 gap-4">
            {stages.map((stage) => (
              <div key={stage.id} className={stage.status === "Active" ? "rounded-2xl border-2 border-blue-600 bg-white p-5 shadow-sm" : "rounded-2xl border bg-white p-5 shadow-sm"}>
                <div className="font-semibold">{stage.id}. {stage.title}</div>
                <div className="mt-2 text-sm text-slate-500">{stage.desc}</div>
                <div className="mt-4 text-xs text-slate-500">{stage.status}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-[1fr_420px] gap-6">
            <div className="space-y-4">
              <div className="rounded-2xl border bg-white p-5 shadow-sm">
                <div className="font-semibold">Problem Statement</div>
                <p className="mt-3 text-sm text-slate-600">SpecForge provides controlled AI-first development through Research, Specification, Build & Test and Release Prep stages.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border bg-white p-5 shadow-sm">
                  <div className="font-semibold">Architecture Decisions</div>
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    <li>ADR-001: Next.js + Go</li>
                    <li>ADR-002: Git as source of truth</li>
                    <li>ADR-003: Docker sandbox first</li>
                    <li>ADR-004: No iOS/macOS in v1</li>
                  </ul>
                </div>
                <div className="rounded-2xl border bg-white p-5 shadow-sm">
                  <div className="font-semibold">Acceptance Criteria</div>
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    <li>✓ Stage workspace visible</li>
                    <li>✓ Sandbox panel visible</li>
                    <li>✓ Web/API/Android in scope</li>
                  </ul>
                </div>
              </div>
            </div>

            <aside className="rounded-2xl border bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="font-semibold">Isolated Sandbox</div>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs text-green-700">Running</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                <button className="rounded-xl border px-3 py-2">Restart</button>
                <button className="rounded-xl border px-3 py-2">Rebuild</button>
                <button className="rounded-xl border px-3 py-2">Snapshot</button>
              </div>
              <div className="mt-5 space-y-3 text-sm text-slate-600">
                <div>Runtime: Docker</div>
                <div>Web Preview: https://web.local</div>
                <div>API URL: https://api.local</div>
                <div>Android: build/test lane available</div>
              </div>
              <pre className="mt-5 rounded-xl bg-slate-950 p-4 text-xs text-green-300">$ npm run dev{"\n"}server ready on :3000{"\n"}tests: 42/48 passed</pre>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
