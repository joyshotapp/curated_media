const sourceProfiles = {
  Digitimes: { trust_level: "high", trust_score: 3, source_type: "web" },
  CNA: { trust_level: "high", trust_score: 3, source_type: "web" },
  "WEB": { trust_level: "medium", trust_score: 2, source_type: "web" },
  "YOUTUBE": { trust_level: "medium", trust_score: 2, source_type: "youtube" },
  "PODCAST": { trust_level: "medium", trust_score: 2, source_type: "podcast" }
};

export function getSourceProfile(source, sourceType = "web") {
  return sourceProfiles[source] || {
    trust_level: sourceType === "web" ? "medium" : "medium",
    trust_score: sourceType === "web" ? 2 : 2,
    source_type: sourceType
  };
}
