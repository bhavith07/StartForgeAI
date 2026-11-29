const YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";
const CACHE_TTL_MS = 30 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10000;
const MAX_CACHE_ENTRIES = 100;
const searchCache = new Map();

function cleanText(value, maxLength) {
  return String(value || "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLength);
}

function mapVideo(item) {
  const videoId = item?.id?.videoId;
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId || "")) return null;

  const snippet = item.snippet || {};
  return {
    videoId,
    title: cleanText(snippet.title, 180),
    channelTitle: cleanText(snippet.channelTitle, 100),
    description: cleanText(snippet.description, 320),
    publishedAt: snippet.publishedAt || null,
    thumbnailUrl: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || null,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

const STOP_WORDS = new Set([
  "about", "after", "and", "app", "build", "business", "for", "from", "how",
  "into", "market", "model", "platform", "product", "service", "startup", "technology",
  "that", "the", "their", "this", "using", "with",
]);

function getConceptTerms(idea, industry) {
  return [...new Set(`${idea} ${industry}`.toLowerCase().match(/[a-z0-9]+/g) || [])]
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function isRelevantStartupVideo(video, conceptTerms) {
  const searchableText = `${video.title} ${video.description}`.toLowerCase();
  const hasConceptMatch = conceptTerms.some((term) => searchableText.includes(term));
  const hasStartupGuidance = /how to (start|build|launch|validate)|start a |starting a |founder|startup|entrepreneur|entrepreneurship|mvp|validate|validation|business plan|business model|launch|\bbuild\b|\bcreate\b|product-market fit|startup guide/i.test(searchableText);
  return hasConceptMatch && hasStartupGuidance;
}

export async function findStartupLearningVideos({ idea, industry }) {
  const safeIdea = cleanText(idea, 260);
  const safeIndustry = cleanText(industry, 100);

  if (!safeIdea || !safeIndustry) {
    const error = new Error("Enter your startup idea and choose a technology sector first.");
    error.status = 400;
    throw error;
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    const error = new Error("YouTube recommendations need a YouTube Data API key. Add YOUTUBE_API_KEY to backend/.env and restart the backend.");
    error.status = 503;
    throw error;
  }

  const conceptTerms = getConceptTerms(safeIdea, safeIndustry);
  const queries = [
    `how to start ${safeIdea} startup MVP validate`,
    `${safeIdea} startup tutorial build launch`,
    `${safeIndustry} startup idea validation MVP business model`,
  ];
  const cacheKey = queries.join("|").toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const foundById = new Map();
  for (const query of queries) {
    const url = new URL(YOUTUBE_SEARCH_URL);
    url.search = new URLSearchParams({
      part: "snippet",
      type: "video",
      videoEmbeddable: "true",
      order: "rating",
      safeSearch: "strict",
      maxResults: "12",
      q: query,
      key: apiKey,
    }).toString();

    const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const providerMessage = payload?.error?.message;
      const error = new Error(providerMessage
        ? `YouTube search failed: ${providerMessage}`
        : `YouTube search returned HTTP ${response.status}.`);
      error.status = response.status === 403 ? 503 : 502;
      throw error;
    }

    (payload.items || [])
      .map(mapVideo)
      .filter((video) => video?.title && isRelevantStartupVideo(video, conceptTerms))
      .forEach((video) => {
        if (!foundById.has(video.videoId)) foundById.set(video.videoId, video);
      });
  }

  const videos = [...foundById.values()].slice(0, 8);
  const value = { videos, query: queries[0], order: "rating" };
  const cacheDuration = videos.length ? CACHE_TTL_MS : 5 * 60 * 1000;
  searchCache.set(cacheKey, { value, expiresAt: Date.now() + cacheDuration });
  if (searchCache.size > MAX_CACHE_ENTRIES) searchCache.delete(searchCache.keys().next().value);
  return value;
}
