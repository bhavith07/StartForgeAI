import IdeaForm from "../components/IdeaForm";

export default function StartupAnalysis() {
  return (
    <main className="startup-rgb-background min-h-screen px-4 py-8 text-white sm:px-7 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-200">Founder guide / Validate</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Evaluate your technology startup</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200">Assess a SaaS product, mobile app, AI tool, software platform or IT service. Explore its target users, market opportunity, competitors, risks and indicative investment needs.</p>
          </div>
          <span className="w-fit rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-100">Tech founder workspace</span>
        </div>
        <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-2xl shadow-black/20 backdrop-blur-sm"><IdeaForm /></div>
      </div>
    </main>
  );
}
