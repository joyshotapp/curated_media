/**
 * imageGenerator.js
 * Generates a contextually relevant hero image for articles using Gemini 3.1 Flash Image Preview.
 *
 * Strategy:
 *  - Builds a high-specificity editorial prompt from article metadata
 *  - Calls Gemini REST API with responseModalities=["IMAGE"], 16:9, 1K resolution
 *  - Saves the PNG to UPLOADS_DIR/images/{articleId}.png on the API server
 *  - Returns a public URL path (/uploads/images/{articleId}.png) — callers prepend API_PUBLIC_URL if needed
 *  - Returns null (never throws) on any failure
 *
 * TODO (post-MVP): replace disk storage with Cloudflare R2 / S3 for persistence across deploys.
 */

import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { fileURLToPath } from "url";
import { useMockServices } from "./runtimeConfig.js";

const __dirname   = join(fileURLToPath(import.meta.url), "..");
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const IMAGE_MODEL = process.env.LLM_IMAGE_MODEL || "gemini-3.1-flash-image-preview";

// Resolve uploads directory — configurable so Docker can mount a persistent volume
const UPLOADS_DIR = process.env.UPLOADS_DIR || join(__dirname, "../../../../uploads");

// ── Region labels ──────────────────────────────────────────────────────────────
const REGION_LABELS = {
  tw: "Taiwan",  taiwan: "Taiwan",
  jp: "Japan",   japan:  "Japan",
  hk: "Hong Kong", "hong kong": "Hong Kong",
  sg: "Singapore",  singapore:  "Singapore",
  kr: "South Korea", "south korea": "South Korea",
  cn: "China",   china:   "China",
  gb: "United Kingdom", uk: "United Kingdom", "united kingdom": "United Kingdom",
  us: "United States",  usa: "United States",
  de: "Germany",  germany: "Germany",
  fr: "France",   france:  "France",
};

// ── Topic → photographic scene vocabulary ─────────────────────────────────────
const TOPIC_SCENES = {
  technology:    "a modern technology office or data center with server racks and blue LED lighting",
  semiconductor: "a semiconductor fabrication cleanroom — workers in bunny suits inspecting silicon wafers",
  ai:            "a large-scale data center with floor-to-ceiling server racks and glowing indicator lights",
  energy:        "industrial energy infrastructure — high-voltage power lines, transformers, or a wind farm at dusk",
  "renewable energy": "a solar panel field or offshore wind farm under dramatic skies",
  finance:       "a gleaming financial district skyline at night, or a stock exchange trading floor",
  banking:       "the monumental stone facade of an international bank headquarters",
  politics:      "a government parliamentary chamber or the stone exterior of a legislative building",
  diplomacy:     "an international summit hall with national flags or a formal state meeting room",
  business:      "a corporate headquarters lobby with floor-to-ceiling glass, or a business district aerial",
  trade:         "a busy commercial container port with towering cranes loading cargo ships",
  environment:   "an industrial smokestack contrasted with a pristine green forest or coral reef",
  health:        "a biomedical research laboratory with microscopes and scientists examining samples",
  supply_chain:  "an automated logistics warehouse interior with conveyor belts and robotic palletizers",
  geopolitics:   "a long aerial view of a strategically significant coastal city at golden hour",
  media:         "a professional broadcast newsroom with live screens and camera equipment",
  startups:      "a vibrant co-working space with exposed brick, whiteboards, and natural light",
  retail:        "a well-lit modern retail store interior or a busy shopping district streetscape",
  manufacturing: "a large factory floor with industrial robots and assembly line machinery",
  aviation:      "an airport runway with a commercial aircraft during takeoff, heat haze visible",
  shipping:      "a massive container ship at sea in open water from a low drone angle",
};

// ── Prompt builder ────────────────────────────────────────────────────────────
export function buildImagePrompt(article) {
  const {
    title         = "",
    topics        = [],
    entities      = [],
    summary       = "",
    source_region,
    source_country,
    content_type,
  } = article;

  // Geographic label
  const geoKey = (source_region || source_country || "").toLowerCase();
  const geo    = REGION_LABELS[geoKey] || source_region || "";

  // Best-matching scene from topics
  const scene = topics
    .map(t => TOPIC_SCENES[t.toLowerCase()])
    .filter(Boolean)[0]
    || (topics[0] ? `a ${topics[0]} industry environment with professional activity` : "a global business or financial news environment");

  // Named entities — organisations/places only, limit to 3 for concision
  const namedEntities = (Array.isArray(entities) ? entities : [])
    .filter(e => typeof e === "string")
    .slice(0, 3)
    .join(", ");

  // Mood from content_type
  const moodMap = {
    opinion:  "contemplative mood, soft depth-of-field, cool desaturated tones, evening light",
    analysis: "measured and informative, even neutral lighting, slightly desaturated editorial tones",
  };
  const mood = moodMap[content_type] || "authoritative and urgent Reuters wire-service aesthetic, sharp focus, natural light";

  const lines = [
    `Create a cinematic editorial news photograph for the following headline: "${title}".`,
    `Scene: ${scene}${geo ? `, photographed in ${geo}` : ""}.`,
    namedEntities ? `Visual context references: ${namedEntities}.` : "",
    summary ? `Article summary (for compositional context only): ${summary.slice(0, 180)}.` : "",
    `Photography direction: documentary photojournalism, ${mood}, wide 16:9 composition, professional camera perspective.`,
    `Mandatory constraints: zero visible text anywhere in the image, no watermarks, no logos, no UI or graphic overlays, no identifiable human faces.`,
    `The result must look like a professional wire-service photograph (Reuters / AP / Bloomberg) ready for front-page publication in a major financial newspaper.`,
  ];

  return lines.filter(Boolean).join("\n");
}

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Generate a hero image for an article and save it to disk.
 *
 * @param {object} article  Must have at least { id, title }. Richer metadata yields better images.
 * @returns {Promise<string|null>}  Public URL path "/uploads/images/{id}.png", or null on failure.
 */
export async function generateArticleImage(article) {
  if (useMockServices()) return null;

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    console.warn("[imageGenerator] GEMINI_API_KEY not set — skipping AI image generation");
    return null;
  }

  const prompt   = buildImagePrompt(article);
  const endpoint = `${GEMINI_BASE}/${IMAGE_MODEL}:generateContent?key=${key}`;

  const requestBody = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseModalities: ["IMAGE"],
      imageConfig: {
        aspectRatio: "16:9",
        imageSize:   "1K",    // 1376×768 — best quality / size balance for editorial use
      },
    },
  };

  try {
    const res = await fetch(endpoint, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini Image API responded with ${res.status}: ${errText.slice(0, 300)}`);
    }

    const data     = await res.json();
    const parts    = data.candidates?.[0]?.content?.parts || [];
    const imgPart  = parts.find(p => !p.thought && p.inlineData?.mimeType?.startsWith("image/"));

    if (!imgPart) {
      throw new Error("Gemini returned no image part in response");
    }

    const { mimeType, data: b64 } = imgPart.inlineData;
    const ext = mimeType === "image/jpeg" ? "jpg" : "png";

    // Persist to disk so the image is served as a normal static URL
    const imagesDir = join(UPLOADS_DIR, "images");
    await mkdir(imagesDir, { recursive: true });
    const filename  = `${article.id}.${ext}`;
    await writeFile(join(imagesDir, filename), Buffer.from(b64, "base64"));

    const publicPath = `/uploads/images/${filename}`;
    console.log(`[imageGenerator] AI image saved for article ${article.id} → ${publicPath}`);

    // Verify image relevance with vision model before returning
    const relevance = await verifyImageRelevance(b64, mimeType, article);
    return { path: publicPath, relevance };

  } catch (err) {
    console.warn(`[imageGenerator] generation failed for article "${article.id}": ${err.message}`);
    return null;
  }
}
