// Runtime-mutable source registry organized by region + source type.
// Resets on server restart; swap with DB for persistence.

let sourceRegistry = {
  regions: {
    north_america: {
      label: "北美",
      sources: [
        { host: "www.technologyreview.com",  label: "MIT Technology Review", type: "media",    lang: "en", enabled: true },
        { host: "www.wired.com",             label: "Wired",                 type: "media",    lang: "en", enabled: true },
        { host: "techcrunch.com",            label: "TechCrunch",            type: "media",    lang: "en", enabled: true },
        { host: "www.theinformation.com",    label: "The Information",       type: "media",    lang: "en", enabled: true },
        { host: "www.bloomberg.com",         label: "Bloomberg Technology",  type: "media",    lang: "en", enabled: true },
        { host: "venturebeat.com",           label: "VentureBeat",           type: "media",    lang: "en", enabled: true },
        { host: "hai.stanford.edu",          label: "Stanford HAI",          type: "research", lang: "en", enabled: true },
        { host: "www.brookings.edu",         label: "Brookings AI",          type: "research", lang: "en", enabled: true },
        { host: "www.mckinsey.com",          label: "McKinsey Digital",      type: "research", lang: "en", enabled: true },
        { host: "www.whitehouse.gov",        label: "White House AI",        type: "official", lang: "en", enabled: true },
        { host: "www.nist.gov",              label: "NIST",                  type: "official", lang: "en", enabled: true },
        { host: "ised-isde.canada.ca",       label: "Canada AI",            type: "official", lang: "en", enabled: true },
        { host: "news.ycombinator.com",      label: "Hacker News",           type: "community", lang: "en", enabled: true },
        { host: "www.theverge.com",          label: "The Verge",             type: "media",    lang: "en", enabled: true },
        { host: "arstechnica.com",           label: "Ars Technica",          type: "media",    lang: "en", enabled: true },
        { host: "feeds.arstechnica.com",     label: "Ars Technica RSS",      type: "media",    lang: "en", enabled: true },
        { host: "hbr.org",                   label: "Harvard Business Review", type: "research", lang: "en", enabled: true },
        { host: "spectrum.ieee.org",         label: "IEEE Spectrum",         type: "research", lang: "en", enabled: true },
        { host: "www.thecipherbrief.com",    label: "The Cipher Brief",      type: "media",    lang: "en", enabled: true },
      ]
    },
    europe: {
      label: "歐洲",
      sources: [
        { host: "www.theregister.com",       label: "The Register",          type: "media",    lang: "en", enabled: true },
        { host: "sifted.eu",                 label: "Sifted",                type: "media",    lang: "en", enabled: true },
        { host: "www.euractiv.com",          label: "Euractiv Digital",      type: "media",    lang: "en", enabled: true },
        { host: "www.ft.com",                label: "Financial Times",       type: "media",    lang: "en", enabled: true },
        { host: "www.economist.com",         label: "The Economist",         type: "media",    lang: "en", enabled: true },
        { host: "digital-strategy.ec.europa.eu", label: "EU Digital Strategy", type: "official", lang: "en", enabled: true },
        { host: "www.gov.uk",                label: "UK Gov AI",             type: "official", lang: "en", enabled: true },
        { host: "www.turing.ac.uk",          label: "Alan Turing Institute", type: "research", lang: "en", enabled: true },
      ]
    },
    northeast_asia: {
      label: "東北亞",
      sources: [
        { host: "asia.nikkei.com",           label: "Nikkei Asia",           type: "media",    lang: "en", enabled: true },
        { host: "xtech.nikkei.com",          label: "日経クロステック",       type: "media",    lang: "ja", enabled: true },
        { host: "www.koreaherald.com",       label: "Korea Herald",          type: "media",    lang: "en", enabled: true },
        { host: "zdnet.co.kr",               label: "ZDNet Korea",           type: "media",    lang: "ko", enabled: true },
        { host: "www3.nhk.or.jp",            label: "NHK World",             type: "media",    lang: "en", enabled: true },
        { host: "feed.koreatimes.co.kr",     label: "Korea Times",           type: "media",    lang: "en", enabled: true },
        { host: "www.meti.go.jp",            label: "經產省 METI",           type: "official", lang: "ja", enabled: true },
        { host: "www.msit.go.kr",            label: "科技部 MSIT",           type: "official", lang: "ko", enabled: true },
      ]
    },
    southeast_asia: {
      label: "東南亞",
      sources: [
        { host: "www.techinasia.com",        label: "Tech in Asia",          type: "media",    lang: "en", enabled: true },
        { host: "kr-asia.com",               label: "KrASIA",                type: "media",    lang: "en", enabled: true },
        { host: "yourstory.com",             label: "YourStory",             type: "media",    lang: "en", enabled: true },
        { host: "e27.co",                    label: "e27",                   type: "media",    lang: "en", enabled: true },
        { host: "www.channelnewsasia.com",   label: "Channel NewsAsia",      type: "media",    lang: "en", enabled: true },
        { host: "www.straitstimes.com",      label: "Straits Times",         type: "media",    lang: "en", enabled: true },
        { host: "www.smartnation.gov.sg",    label: "Smart Nation SG",       type: "official", lang: "en", enabled: true },
        { host: "niti.gov.in",               label: "NITI Aayog India",      type: "official", lang: "en", enabled: true },
        { host: "aisingapore.org",           label: "AI Singapore",          type: "research", lang: "en", enabled: true },
      ]
    },
    greater_china: {
      label: "大中華",
      sources: [
        { host: "www.ithome.com.tw",         label: "iThome",                type: "media",    lang: "zh", enabled: true },
        { host: "www.inside.com.tw",         label: "INSIDE",                type: "media",    lang: "zh", enabled: true },
        { host: "36kr.com",                  label: "36Kr",                  type: "media",    lang: "zh", enabled: true },
        { host: "www.scmp.com",              label: "South China Morning Post", type: "media", lang: "en", enabled: true },
      ]
    },
  },
  youtube: [
    { host: "youtube.com",     label: "YouTube",  enabled: true },
    { host: "www.youtube.com", label: "YouTube",  enabled: true },
    { host: "youtu.be",        label: "YouTube",  enabled: true }
  ],
  podcast: [
    { host: "feeds.simplecast.com",  label: "Simplecast",       enabled: true },
    { host: "open.spotify.com",      label: "Spotify Podcasts", enabled: true }
  ]
};

export function getRegistry() {
  return sourceRegistry;
}

function flattenRegionSources() {
  return Object.values(sourceRegistry.regions).flatMap(r => r.sources);
}

export function getAllowedHosts(sourceType) {
  if (sourceType === "web") {
    return flattenRegionSources().filter(s => s.enabled).map(s => s.host);
  }
  return (sourceRegistry[sourceType] || [])
    .filter(s => s.enabled)
    .map(s => s.host);
}

export function addSource(sourceType, host, label, options = {}) {
  if (sourceType === "web") {
    const region = options.region || "greater_china";
    if (!sourceRegistry.regions[region]) {
      sourceRegistry.regions[region] = { label: region, sources: [] };
    }
    const exists = sourceRegistry.regions[region].sources.find(s => s.host === host);
    if (!exists) {
      sourceRegistry.regions[region].sources.push({
        host,
        label: label || host,
        type: options.type || "media",
        lang: options.lang || "en",
        enabled: true
      });
    }
    return;
  }
  if (!sourceRegistry[sourceType]) sourceRegistry[sourceType] = [];
  const exists = sourceRegistry[sourceType].find(s => s.host === host);
  if (!exists) sourceRegistry[sourceType].push({ host, label: label || host, enabled: true });
}

export function updateSource(sourceType, host, patch) {
  if (sourceType === "web") {
    for (const region of Object.values(sourceRegistry.regions)) {
      const src = region.sources.find(s => s.host === host);
      if (src) { Object.assign(src, patch); return; }
    }
    return;
  }
  const src = (sourceRegistry[sourceType] || []).find(s => s.host === host);
  if (src) Object.assign(src, patch);
}

export function removeSource(sourceType, host) {
  if (sourceType === "web") {
    for (const region of Object.values(sourceRegistry.regions)) {
      region.sources = region.sources.filter(s => s.host !== host);
    }
    return;
  }
  if (sourceRegistry[sourceType]) {
    sourceRegistry[sourceType] = sourceRegistry[sourceType].filter(s => s.host !== host);
  }
}

export function assertAllowedSource(sourceType, url) {
  if (!url) return { allowed: true, reason: "empty_url_allowed_for_local_transcript" };

  const allowedHosts = getAllowedHosts(sourceType);
  const host = new URL(url).host;
  const allowed = allowedHosts.includes(host);
  return {
    allowed,
    host,
    reason: allowed ? "allowed" : "host_not_in_whitelist"
  };
}

export function findSourceByHost(host) {
  for (const [regionKey, region] of Object.entries(sourceRegistry.regions)) {
    const src = region.sources.find(s => s.host === host);
    if (src) return { ...src, region: regionKey, region_label: region.label };
  }
  return null;
}

export function getRegions() {
  return Object.entries(sourceRegistry.regions).map(([key, val]) => ({
    key,
    label: val.label,
    source_count: val.sources.length,
    enabled_count: val.sources.filter(s => s.enabled).length,
  }));
}
