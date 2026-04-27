const DEFAULT_CONTENT_TYPES = [
  {
    id: "case_study",
    label: "導入案例",
    short_label: "案例",
    min_words: 2500,
    max_words: 3500,
    description: "某企業或國家 AI 導入全過程",
    prompt_goal: "某企業或國家 AI 導入全過程",
    structure: [
      "## 問題從哪裡來",
      "## 他們怎麼做的",
      "## 真正有效的是什麼",
      "## 換作是你，可以複製什麼"
    ],
    enabled: true,
    system: true,
    sort_order: 10
  },
  {
    id: "policy_analysis",
    label: "政策解讀",
    short_label: "政策",
    min_words: 2000,
    max_words: 3000,
    description: "法規政策影響分析",
    prompt_goal: "法規政策影響分析",
    structure: [
      "## 真正的問題是什麼",
      "## 政策核心與爭議點",
      "## 對企業的直接衝擊",
      "## 現在該看什麼、做什麼"
    ],
    enabled: true,
    system: true,
    sort_order: 20
  },
  {
    id: "tech_deep_dive",
    label: "技術深潛",
    short_label: "技術",
    min_words: 2000,
    max_words: 3000,
    description: "技術突破解析",
    prompt_goal: "技術突破解析",
    structure: [
      "## 技術本身解決了什麼問題",
      "## 為什麼現在才出現",
      "## 部署門檻與真實限制",
      "## 五年後這件事會變成什麼"
    ],
    enabled: true,
    system: true,
    sort_order: 30
  },
  {
    id: "market_report",
    label: "市場快報",
    short_label: "市場",
    min_words: 1500,
    max_words: 2000,
    description: "投資與市場趨勢",
    prompt_goal: "投資與市場趨勢整理",
    structure: [
      "## 這份數字說了什麼",
      "## 誰跑在前面，誰掉了隊",
      "## 表面之下的結構性原因",
      "## 決策者實際需要做的事"
    ],
    enabled: true,
    system: true,
    sort_order: 40
  },
  {
    id: "global_roundup",
    label: "全球週報",
    short_label: "週報",
    min_words: 3000,
    max_words: 4000,
    description: "多國同主題橫向比較",
    prompt_goal: "多國同主題橫向比較",
    structure: [
      "## 本週全球重點",
      "## 各國動向比較",
      "## 對台灣的意義",
      "## 企業該怎麼看",
      "## 後續追蹤"
    ],
    enabled: true,
    system: true,
    sort_order: 50
  },
  {
    id: "interview",
    label: "人物觀點",
    short_label: "人物",
    min_words: 1800,
    max_words: 2500,
    description: "關鍵人物訪談或觀點",
    prompt_goal: "關鍵人物訪談或觀點整理",
    structure: [
      "## 這位人物的重要性",
      "## 核心觀點",
      "## 背後脈絡",
      "## 對產業的啟示"
    ],
    enabled: true,
    system: true,
    sort_order: 60
  }
];

function sanitizeId(value = "") {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function toPositiveInt(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallback;
}

function normalizeStructure(value, fallback = []) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || "").trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  }
  return fallback;
}

export function normalizeContentTypes(input = DEFAULT_CONTENT_TYPES) {
  const defaultsMap = new Map(DEFAULT_CONTENT_TYPES.map((item) => [item.id, item]));
  const provided = Array.isArray(input) && input.length > 0 ? input : DEFAULT_CONTENT_TYPES;
  const normalized = [];
  const seen = new Set();

  for (const [index, raw] of provided.entries()) {
    const seed = defaultsMap.get(raw?.id) || null;
    const id = sanitizeId(raw?.id || seed?.id || "");
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const minWords = toPositiveInt(raw?.min_words, seed?.min_words ?? 1800);
    const maxWords = Math.max(toPositiveInt(raw?.max_words, seed?.max_words ?? 2600), minWords);

    normalized.push({
      id,
      label: String(raw?.label || seed?.label || id).trim(),
      short_label: String(raw?.short_label || seed?.short_label || raw?.label || seed?.label || id).trim(),
      min_words: minWords,
      max_words: maxWords,
      description: String(raw?.description || seed?.description || "").trim(),
      prompt_goal: String(raw?.prompt_goal || seed?.prompt_goal || raw?.description || seed?.description || "").trim(),
      structure: normalizeStructure(raw?.structure, seed?.structure || []),
      enabled: raw?.enabled !== false,
      system: raw?.system ?? seed?.system ?? false,
      sort_order: toPositiveInt(raw?.sort_order, seed?.sort_order ?? (index + 1) * 10)
    });
  }

  for (const item of DEFAULT_CONTENT_TYPES) {
    if (!seen.has(item.id)) normalized.push({ ...item });
  }

  return normalized.sort((a, b) => (a.sort_order - b.sort_order) || a.label.localeCompare(b.label, "zh-Hant"));
}

export function buildContentTypeMap(contentTypes = DEFAULT_CONTENT_TYPES) {
  return new Map(normalizeContentTypes(contentTypes).map((item) => [item.id, item]));
}

export function getEnabledContentTypes(contentTypes = DEFAULT_CONTENT_TYPES) {
  const normalized = normalizeContentTypes(contentTypes);
  const enabled = normalized.filter((item) => item.enabled !== false);
  return enabled.length ? enabled : normalized;
}

export function resolveContentTypeMeta(contentTypeId, contentTypes = DEFAULT_CONTENT_TYPES) {
  if (!contentTypeId) return null;
  const match = buildContentTypeMap(contentTypes).get(contentTypeId);
  if (match) return match;
  return {
    id: contentTypeId,
    label: contentTypeId,
    short_label: contentTypeId,
    min_words: null,
    max_words: null,
    description: "",
    prompt_goal: "",
    structure: [],
    enabled: true,
    system: false,
    sort_order: 999
  };
}

export function buildContentTypeChoiceText(contentTypes = DEFAULT_CONTENT_TYPES) {
  return getEnabledContentTypes(contentTypes)
    .map((item) => `${item.id} (${item.label})`)
    .join(", ");
}

export { DEFAULT_CONTENT_TYPES };
