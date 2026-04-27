import { getContentTypeOptions } from "./contentTypes.js";
import { getTopicOptions, REGIONS } from "./topicColors.js";

export function normalizeHomeFilters({ topic = "全部", region = "全球", type = "all", settings = null }) {
  const topics = getTopicOptions(settings);
  const contentTypes = getContentTypeOptions(settings);

  return {
    topic: topics.includes(topic) ? topic : "全部",
    region: REGIONS.includes(region) ? region : "全球",
    type: type === "all" || contentTypes.some((item) => item.id === type) ? type : "all"
  };
}

export function matchesHomeSearch(article, query) {
  const normalizedQuery = (query || "").trim().toLowerCase();
  if (!normalizedQuery) return true;

  const haystack = [article?.title, article?.summary, article?.full_text]
    .filter(Boolean)
    .join("\n")
    .toLowerCase();

  return haystack.includes(normalizedQuery);
}
