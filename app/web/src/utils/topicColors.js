export const DEFAULT_TOPICS = ['AI 策略與治理', '企業 AI 導入', 'AI 技術突破', 'AI 應用場景', 'AI 人才與組織', 'AI 投資與市場']

export const TOPICS = ['全部', ...DEFAULT_TOPICS]

export const REGION_LABELS = {
  north_america: '北美',
  europe: '歐洲',
  northeast_asia: '東北亞',
  southeast_asia: '東南亞',
  greater_china: '大中華',
}

export const REGIONS = ['全球', ...Object.values(REGION_LABELS)]

export const REGION_KEY_MAP = {
  '全球': null,
  '北美': 'north_america',
  '歐洲': 'europe',
  '東北亞': 'northeast_asia',
  '東南亞': 'southeast_asia',
  '大中華': 'greater_china',
}

export const TOPIC_CATEGORY_MAP = {
  'AI 策略與治理': ['AI 策略與治理', '政策', '法規', '治理'],
  '企業 AI 導入': ['企業 AI 導入', 'AI 轉型', '導入'],
  'AI 技術突破': ['AI 技術突破', '半導體', '模型', '算力'],
  'AI 應用場景': ['AI 應用場景', '應用', '醫療', '金融', '製造'],
  'AI 人才與組織': ['AI 人才與組織', '人才', '組織', '培訓'],
  'AI 投資與市場': ['AI 投資與市場', '投資', '市場', '融資'],
}

export function getTopicOptions(settings) {
  const configured = Array.isArray(settings?.topic_whitelist) && settings.topic_whitelist.length
    ? settings.topic_whitelist
    : DEFAULT_TOPICS
  return ['全部', ...new Set(configured.filter(Boolean))]
}

export function articleMatchesCategory(article, category) {
  if (category === '全部') return true
  const subTopics = TOPIC_CATEGORY_MAP[category]
  if (!subTopics) {
    return Array.isArray(article.topics)
      ? article.topics.includes(category)
      : article.topic === category
  }
  const articleTopics = Array.isArray(article.topics)
    ? article.topics
    : [article.topic].filter(Boolean)
  return articleTopics.some((t) => subTopics.some((st) => t.includes(st) || st.includes(t)))
}

export function articleMatchesRegion(article, regionLabel) {
  if (regionLabel === '全球' || !regionLabel) return true
  const regionKey = REGION_KEY_MAP[regionLabel]
  if (!regionKey) return true
  return article.source_region === regionKey
}

export function articleMatchesContentType(article, contentTypeId) {
  if (contentTypeId === 'all' || !contentTypeId) return true
  return article.content_type === contentTypeId
}

export const TOPIC_COLORS = {
  '全部':           { bg: '#1B3A5C', label: 'ALL' },
  'AI 策略與治理':  { bg: '#7E22CE', label: 'GOVERNANCE' },
  '企業 AI 導入':   { bg: '#2563EB', label: 'ADOPTION' },
  'AI 技術突破':    { bg: '#0E7490', label: 'TECH' },
  'AI 應用場景':    { bg: '#15803D', label: 'USE CASES' },
  'AI 人才與組織':  { bg: '#B45309', label: 'TALENT' },
  'AI 投資與市場':  { bg: '#EA580C', label: 'MARKET' },
}

export function getTopicColor(topic) {
  if (!topic) return { bg: '#1B3A5C', label: 'AI' }
  return TOPIC_COLORS[topic] || { bg: '#1B3A5C', label: topic.toUpperCase().slice(0, 12) }
}

export const IMPORTANCE_COLORS = {
  high:   { dot: '#E85D04', label: '高重要性' },
  medium: { dot: '#F59E0B', label: '中重要性' },
  low:    { dot: '#6B7280', label: '一般' },
}

export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })
}
