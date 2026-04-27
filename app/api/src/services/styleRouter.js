const topicEditorMap = {
  "AI 策略與治理": "經濟學人式",
  "企業 AI 導入": "FT式",
  "AI 技術突破": "林洧楨式",
  "AI 應用場景": "日経式",
  "AI 人才與組織": "彭博式",
  "AI 投資與市場": "信報式",
};

const regionEditorMap = {
  north_america: "彭博式",
  europe: "經濟學人式",
  northeast_asia: "日経式",
  southeast_asia: "海峽時報式",
  greater_china: "陳良榕式",
};

export function pickEditorStyle({ topics = [], userIndustry = "", region = "" }) {
  for (const topic of topics) {
    if (topicEditorMap[topic]) {
      return topicEditorMap[topic];
    }
  }

  if (region && regionEditorMap[region]) {
    return regionEditorMap[region];
  }

  if (userIndustry.includes("製造")) return "日経式";
  if (userIndustry.includes("金融")) return "FT式";
  if (userIndustry.includes("科技")) return "林洧楨式";
  return "池上式";
}
