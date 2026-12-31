import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ArrowRight, ArrowUpRight, Check, Compass, FileText, Lightbulb, MapPinned, Rocket, Search, Sparkles, Target } from "lucide-react";

const tools = [
  {
    title: "Assess an idea",
    detail: "Turn your concept into a focused problem, first customer, MVP scope, and next experiment.",
    action: "Start assessment",
    path: "/dashboard/analyze",
    icon: Lightbulb,
    tint: "from-teal-500 to-emerald-600",
    label: "START HERE",
  },
  {
    title: "Research competitors",
    detail: "Look up nearby businesses or explore digital products competing for the same users.",
    action: "Open market research",
    path: "/dashboard/competitors",
    icon: Search,
    tint: "from-blue-500 to-indigo-600",
    label: "MARKET",
  },
  {
    title: "Review your work",
    detail: "Return to saved startup assessments, scores, reports, and earlier research.",
    action: "Open dashboard",
    path: "/dashboard",
    icon: FileText,
    tint: "from-violet-500 to-fuchsia-600",
    label: "YOUR REPORTS",
  },
];

const workflow = [
  [Target, "Choose one user problem", "Describe who has the problem and how they handle it today."],
  [MapPinned, "Check the market", "Compare alternatives and verify real businesses in your target location."],
  [Rocket, "Test before building", "Run a small customer test, learn from evidence, then decide what to build."],
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Founder";

  return (
    <main className="min-h-screen bg-[#f5f8fa] px-4 pb-16 pt-8 text-slate-900 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <section className="relative isolate overflow-hidden rounded-[30px] bg-[#102b3b] px-6 py-8 text-white shadow-[0_24px_70px_-38px_rgba(7,47,58,.55)] sm:px-10 sm:py-11 lg:px-14 lg:py-14">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_12%,rgba(20,184,166,.42),transparent_38%),radial-gradient(ellipse_at_0%_100%,rgba(14,116,144,.32),transparent_38%)]" />
          <div className="pointer-events-none absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full border border-white/10" />
          <div className="grid items-center gap-9 lg:grid-cols-[1.1fr_.9fr] lg:gap-14">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/25 bg-teal-100/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[.14em] text-teal-100"><Sparkles size={14} /> Your founder workspace</div>
              <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">Make your next startup move <span className="text-teal-300">clear.</span></h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">Welcome, {firstName}. Start with an idea, check what already exists, and use real feedback to choose what to do next.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => navigate("/dashboard/analyze")} className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-5 py-3 text-sm font-extrabold text-[#082f36] shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:bg-teal-300">Start with an idea <ArrowRight size={16} /></button>
                <button type="button" onClick={() => navigate("/dashboard/competitors")} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15"><Compass size={16} /> Explore the market</button>
              </div>
              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-teal-50/90">
                {["Idea assessment", "Local business search", "Industry research"].map((item) => <span key={item} className="inline-flex items-center gap-1.5"><Check size={14} className="text-teal-300" />{item}</span>)}
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#0a202d]/55 p-4 shadow-inner backdrop-blur sm:p-5">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div><p className="text-sm font-bold">A simple path forward</p><p className="mt-1 text-xs text-slate-300">Move from question to evidence</p></div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-300/15 text-teal-200"><Rocket size={20} /></span>
              </div>
              <ol className="mt-3 space-y-1">
                {workflow.map(([Icon, title, detail], index) => (
                  <li key={title} className="flex gap-3 rounded-xl px-2 py-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-teal-200"><Icon size={16} /></span>
                    <div className="min-w-0"><p className="text-sm font-bold"><span className="mr-2 text-xs font-bold text-teal-300">0{index + 1}</span>{title}</p><p className="mt-1 text-xs leading-5 text-slate-300">{detail}</p></div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="mt-9" aria-labelledby="tools-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-teal-700">Get something done</p><h2 id="tools-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Choose your next step</h2></div>
            <p className="max-w-md text-sm leading-6 text-slate-600">Each tool gives you a practical starting point. Verify important facts before you make a business decision.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {tools.map(({ title, detail, action, path, icon: Icon, tint, label }) => (
              <button key={title} type="button" onClick={() => navigate(path)} className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-teal-200 hover:shadow-[0_18px_40px_-28px_rgba(13,148,136,.6)] sm:p-6">
                <div className="flex items-start justify-between"><span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tint} text-white shadow-md`}><Icon size={21} /></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-extrabold tracking-[.12em] text-slate-500">{label}</span></div>
                <h3 className="mt-5 text-lg font-extrabold text-slate-900">{title}</h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{detail}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-teal-800">{action}<ArrowUpRight size={15} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-8 flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:flex-row sm:items-center sm:px-7">
          <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Sparkles size={18} /></span><div><h2 className="font-bold text-slate-900">A quick note on AI results</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">Assessments are suggestions, and map coverage is incomplete. Use the tools to decide what to investigate, then validate with customers and reliable sources.</p></div></div>
          <button type="button" onClick={() => navigate("/dashboard")} className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-teal-800 hover:text-teal-950">View saved work <ArrowRight size={15} /></button>
        </section>
      </div>
    </main>
  );
}
