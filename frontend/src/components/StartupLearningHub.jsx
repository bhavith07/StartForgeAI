import { useState } from "react";
import axios from "axios";
import API_BASE_URL from "../config/api";
import { ArrowUpRight, BookOpenCheck, CircleCheck, CirclePlay, Lightbulb, LoaderCircle, Rocket, Search, Users } from "lucide-react";

const STARTUP_STEPS = [
  { title: "Find a real problem", detail: "Talk to people who experience it. Write down what they do today and what frustrates them.", icon: Search },
  { title: "Validate demand", detail: "Interview potential customers and test a simple landing page or prototype before investing heavily.", icon: Users },
  { title: "Build a small MVP", detail: "Choose one painful use case and build the smallest version that lets users try the core value.", icon: Rocket },
  { title: "Measure and improve", detail: "Watch real users, track whether the product solves the problem, and use that evidence to decide what to build next.", icon: CircleCheck },
];

export default function StartupLearningHub({ idea, industry, audience }) {
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function searchVideos() {
    setLoading(true);
    setError("");
    setVideos([]);
    setSelectedVideo(null);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API_BASE_URL}/api/learning/videos`, { idea, industry, audience }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const foundVideos = response.data.videos || [];
      setVideos(foundVideos);
      setSelectedVideo(foundVideos[0] || null);
      if (!foundVideos.length) setError("No embeddable startup how-to videos matched this concept. Try a shorter idea or a more specific technology sector.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load videos. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-10 rounded-3xl border border-white/15 bg-slate-950/35 p-5 text-white shadow-xl backdrop-blur-sm sm:p-8" aria-labelledby="startup-learning-title">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-300/15 text-teal-200"><BookOpenCheck size={22} /></span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-200">Your startup learning path</p>
          <h2 id="startup-learning-title" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Learn how to take your idea from concept to launch</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-200">Start with these practical steps, then explore highly rated YouTube videos matched to the idea and sector you entered above.</p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {STARTUP_STEPS.map(({ title, detail, icon: Icon }, index) => (
          <article key={title} className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-2 text-teal-200"><Icon size={17} /><span className="text-xs font-bold uppercase tracking-wide">Step {index + 1}</span></div>
            <h3 className="mt-3 font-bold text-white">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">{detail}</p>
          </article>
        ))}
      </div>

      <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-white/10 bg-slate-950/35 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-bold"><Lightbulb size={18} className="text-amber-300" /> Videos for your startup concept</h3>
          <p className="mt-1 text-sm leading-6 text-slate-300">Search uses your idea and sector, then keeps videos that mention both the concept and startup-building guidance. YouTube returns them in rating order.</p>
        </div>
        <button type="button" onClick={searchVideos} disabled={loading || !idea?.trim() || !industry} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-50">
          {loading ? <LoaderCircle size={17} className="animate-spin" /> : <Search size={17} />}
          {loading ? "Finding videos…" : "Find top-rated videos"}
        </button>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm leading-6 text-amber-100">{error}</p>}

      {selectedVideo && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,.8fr)]">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-lg">
            <div className="aspect-video">
              <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${selectedVideo.videoId}?rel=0`} title={selectedVideo.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
            </div>
            <div className="p-4">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-300/15 px-2.5 py-1 text-xs font-bold text-amber-200"><CirclePlay size={14} /> Top-rated match</div>
              <h4 className="font-bold leading-6 text-white">{selectedVideo.title}</h4>
              <p className="mt-1 text-sm text-slate-300">{selectedVideo.channelTitle}</p>
              <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-300">{selectedVideo.description}</p>
              <a href={selectedVideo.watchUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-200 hover:text-teal-100">Open on YouTube <ArrowUpRight size={15} /></a>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-200"><CirclePlay size={16} className="text-teal-200" /> More concept matches</h4>
            {videos.map((video, index) => (
              <button type="button" key={video.videoId} onClick={() => setSelectedVideo(video)} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${selectedVideo.videoId === video.videoId ? "border-teal-300/60 bg-teal-300/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
                {video.thumbnailUrl ? <img src={video.thumbnailUrl} alt="" loading="lazy" className="h-16 w-28 shrink-0 rounded-lg object-cover" /> : <span className="flex h-16 w-28 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-teal-200"><CirclePlay /></span>}
                <span className="min-w-0"><span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-teal-200">{index === 0 ? "Top rating" : `Match ${index + 1}`}</span><span className="line-clamp-2 block text-sm font-semibold leading-5 text-white">{video.title}</span><span className="mt-1 block truncate text-xs text-slate-400">{video.channelTitle}</span></span>
              </button>
            ))}
            <p className="text-xs leading-5 text-slate-400">YouTube’s rating sort is an internal score, not simply a count of likes. Video availability and recommendations can change.</p>
          </div>
        </div>
      )}
    </section>
  );
}
