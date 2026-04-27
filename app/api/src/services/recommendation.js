function buildRecommendationReason(article, topicMatch, trustLevel, user) {
  const reasons = [];

  if (topicMatch > 0) {
    reasons.push(`符合你的關注主題 ${topicMatch} 項`);
  }
  if (trustLevel === "high") {
    reasons.push("來源可信度高");
  }
  if (article.status === "ready") {
    reasons.push("內容已通過自動品質檢查");
  } else if (article.status === "needs_review") {
    reasons.push("內容需人工覆核");
  }
  if (!user) {
    reasons.push("依重要性與來源排序");
  }

  return reasons.join(" / ");
}

export function rankArticlesForUser(allArticles, user, behaviors = []) {
  if (!user) {
    return [...allArticles]
      .map((article) => ({
        ...article,
        recommendation_score: article.importance_score * 10 + (article.trust_score || 0) * 5,
        recommendation_reason: buildRecommendationReason(article, 0, article.trust_level, null)
      }))
      .sort((a, b) => b.recommendation_score - a.recommendation_score);
  }

  const interests = new Set(user.interests || []);

  // Build behavior-based topic weights when enough data exists (cold-start threshold: 10).
  // user_behaviors has: article_id + action ('view'|'click'|'save'|'skip').
  // We look up each article's topics from allArticles to avoid a separate DB query.
  const behaviorWeights = new Map();
  const WEIGHT_BY_ACTION = { save: 3, click: 2, view: 1, skip: -1 };
  if (behaviors.length >= 10) {
    const articleTopicMap = new Map(allArticles.map((a) => [a.id, a.topics || []]));
    for (const b of behaviors) {
      const w = WEIGHT_BY_ACTION[b.action] ?? 0;
      for (const topic of articleTopicMap.get(b.article_id) || []) {
        behaviorWeights.set(topic, (behaviorWeights.get(topic) || 0) + w);
      }
    }
  }

  return [...allArticles]
    .map((article) => {
      const topicMatch = (article.topics || []).filter((t) => interests.has(t)).length;
      const behaviorBoost =
        behaviorWeights.size > 0
          ? (article.topics || []).reduce((sum, t) => sum + (behaviorWeights.get(t) || 0), 0)
          : 0;
      return {
        ...article,
        recommendation_score:
          article.importance_score * 10 + topicMatch * 15 + (article.trust_score || 0) * 5 + behaviorBoost * 2,
        recommendation_reason: buildRecommendationReason(article, topicMatch, article.trust_level, user)
      };
    })
    .sort((a, b) => b.recommendation_score - a.recommendation_score);
}
