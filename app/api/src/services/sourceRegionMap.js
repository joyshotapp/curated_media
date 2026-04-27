import { findSourceByHost } from "./sourceRegistry.js";

const HOST_COUNTRY_MAP = {
  "www.technologyreview.com": "US",
  "www.wired.com": "US",
  "techcrunch.com": "US",
  "www.theinformation.com": "US",
  "www.bloomberg.com": "US",
  "venturebeat.com": "US",
  "hai.stanford.edu": "US",
  "www.brookings.edu": "US",
  "www.mckinsey.com": "US",
  "www.whitehouse.gov": "US",
  "www.nist.gov": "US",
  "news.ycombinator.com": "US",
  "ised-isde.canada.ca": "CA",
  "www.theregister.com": "UK",
  "www.ft.com": "UK",
  "www.economist.com": "UK",
  "www.gov.uk": "UK",
  "www.turing.ac.uk": "UK",
  "sifted.eu": "EU",
  "www.euractiv.com": "EU",
  "digital-strategy.ec.europa.eu": "EU",
  "asia.nikkei.com": "JP",
  "xtech.nikkei.com": "JP",
  "www3.nhk.or.jp": "JP",
  "www.meti.go.jp": "JP",
  "www.koreaherald.com": "KR",
  "zdnet.co.kr": "KR",
  "feed.koreatimes.co.kr": "KR",
  "www.msit.go.kr": "KR",
  "www.techinasia.com": "SG",
  "kr-asia.com": "SG",
  "e27.co": "SG",
  "www.channelnewsasia.com": "SG",
  "www.straitstimes.com": "SG",
  "www.smartnation.gov.sg": "SG",
  "aisingapore.org": "SG",
  "yourstory.com": "IN",
  "niti.gov.in": "IN",
  "www.ithome.com.tw": "TW",
  "www.inside.com.tw": "TW",
  "www.scmp.com": "HK",
  "36kr.com": "CN",
};

const COUNTRY_LABEL = {
  US: "美國", CA: "加拿大", UK: "英國", EU: "歐盟",
  JP: "日本", KR: "韓國",
  SG: "新加坡", IN: "印度", TH: "泰國", VN: "越南", MY: "馬來西亞", ID: "印尼", PH: "菲律賓",
  TW: "台灣", HK: "香港", CN: "中國",
};

const COUNTRY_FLAG = {
  US: "🇺🇸", CA: "🇨🇦", UK: "🇬🇧", EU: "🇪🇺",
  JP: "🇯🇵", KR: "🇰🇷",
  SG: "🇸🇬", IN: "🇮🇳", TH: "🇹🇭", VN: "🇻🇳", MY: "🇲🇾", ID: "🇮🇩", PH: "🇵🇭",
  TW: "🇹🇼", HK: "🇭🇰", CN: "🇨🇳",
};

export function resolveSourceMeta(url) {
  if (!url) return { source_region: null, source_country: null, source_lang: "zh", country_label: null, country_flag: null };
  try {
    const host = new URL(url).host;
    const registered = findSourceByHost(host);
    const country = HOST_COUNTRY_MAP[host] || null;
    return {
      source_region: registered?.region || null,
      source_country: country,
      source_lang: registered?.lang || "en",
      country_label: country ? (COUNTRY_LABEL[country] || country) : null,
      country_flag: country ? (COUNTRY_FLAG[country] || null) : null,
    };
  } catch {
    return { source_region: null, source_country: null, source_lang: "en", country_label: null, country_flag: null };
  }
}

export function getCountryLabel(code) {
  return COUNTRY_LABEL[code] || code || "";
}

export function getCountryFlag(code) {
  return COUNTRY_FLAG[code] || "";
}

export { HOST_COUNTRY_MAP, COUNTRY_LABEL, COUNTRY_FLAG };
