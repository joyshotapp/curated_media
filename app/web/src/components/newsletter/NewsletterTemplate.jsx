import React from 'react'
import { ExternalLink } from 'lucide-react'

/**
 * Parses plain-text newsletter content into structured blocks.
 * Supports two formats:
 *   1. 【N】 Title（重要性 X/10）... sections
 *   2. Plain paragraphs
 */
function parseContent(text = '') {
  if (!text.trim()) return []

  const blocks = []
  // Split on separator lines: ────, ════, ---, ━━━ etc. (any 4+ repeated box-drawing or dash chars)
  const sections = text.split(/\n+[\-─━═─—──]{4,}\n+/u)

  sections.forEach((section, idx) => {
    const trimmed = section.trim()
    if (!trimmed) return

    // First non-story section is the editorial intro
    if (idx === 0 && !trimmed.match(/^【\d+】/)) {
      blocks.push({ type: 'intro', text: trimmed })
      return
    }

    // Detect "closing" sections (decision background / action recommendations — no 【N】 marker)
    // These are editorial footers, not article cards
    if (!trimmed.match(/^【\d+】/)) {
      blocks.push({ type: 'footer', text: trimmed })
      return
    }

    const lines = trimmed.split('\n')
    const story = { type: 'story' }

    lines.forEach((line) => {
      const titleMatch = line.match(/^【(\d+)】\s*(.+?)(?:（重要性\s*(\d+)\/10）)?\s*$/)
      if (titleMatch) {
        story.num = titleMatch[1]
        story.title = titleMatch[2].trim()
        story.importance = titleMatch[3] ? parseInt(titleMatch[3]) : null
        return
      }
      if (line.startsWith('摘要：')) {
        story.summary = line.slice(3).trim()
        return
      }
      const insightMatch = line.match(/^對\s*(.+?)\s*的意義：(.+)$/)
      if (insightMatch) {
        story.role = insightMatch[1].trim()
        story.insight = insightMatch[2].trim()
        return
      }
      if (line.startsWith('相關主題：')) {
        story.topics = line.slice(5).trim().split(/[、,，]/).map((t) => t.trim()).filter(Boolean)
        return
      }
      if (line.startsWith('來源：')) {
        story.url = line.slice(3).trim()
        return
      }
      if (line.trim() && !story.body) {
        story.body = line.trim()
      }
    })

    if (story.title || story.summary || story.body) {
      blocks.push(story)
    }
  })

  if (blocks.length === 0) {
    blocks.push({ type: 'plain', text })
  }

  return blocks
}

function ImportanceDots({ score }) {
  if (!score) return null
  const level = score >= 9 ? 3 : score >= 7 ? 2 : 1
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`w-2 h-2 rounded-full ${i <= level ? 'bg-[#E85D04]' : 'bg-gray-200'}`}
        />
      ))}
      <span className="ml-1 text-[10px] text-editorial-muted">{score}/10</span>
    </span>
  )
}

export default function NewsletterTemplate({ content, subject }) {
  const blocks = parseContent(content)
  const storyBlocks = blocks.filter((b) => b.type === 'story')
  const introBlock = blocks.find((b) => b.type === 'intro')
  const plainBlock = blocks.find((b) => b.type === 'plain')

  return (
    <div className="bg-white border border-editorial-border max-w-2xl font-sans">
      {/* Email header */}
      <div className="bg-[#1B3A5C] px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-[#E85D04] flex items-center justify-center">
            <span className="text-white font-black text-[10px] tracking-wide">CM</span>
          </div>
          <span className="text-white font-black text-sm tracking-wide uppercase">
            Curated<span className="text-[#E85D04]">.</span>Media
          </span>
        </div>
        <span className="text-blue-300 text-xs tracking-editorial uppercase">個人化電子報</span>
      </div>

      {/* Subject line */}
      {subject && (
        <div className="border-b-2 border-[#E85D04] bg-amber-50 px-6 py-3">
          <p className="text-[#1B3A5C] font-black text-base leading-tight">{subject}</p>
        </div>
      )}

      <div className="px-6 py-5">
        {/* Intro paragraph */}
        {introBlock && (
          <p className="text-editorial-text text-sm leading-[1.8] mb-6 pb-5 border-b border-editorial-border">
            {introBlock.text}
          </p>
        )}

        {/* Plain text fallback */}
        {plainBlock && (
          <div className="text-editorial-text text-sm leading-[1.8] whitespace-pre-wrap">
            {plainBlock.text}
          </div>
        )}

        {/* Story cards */}
        {storyBlocks.length > 0 && (
          <div className="space-y-6">
            {storyBlocks.map((story, i) => (
              <article key={i} className="border border-editorial-border">
                {/* Card header */}
                <div className="bg-gray-50 px-4 py-3 flex items-start justify-between gap-3 border-b border-editorial-border">
                  <div className="flex items-start gap-3">
                    <span className="text-[#E85D04] font-black text-sm shrink-0">
                      [{story.num || String(i + 1).padStart(2, '0')}]
                    </span>
                    <h3 className="font-black text-editorial-text text-sm leading-snug">
                      {story.title || story.body}
                    </h3>
                  </div>
                  <ImportanceDots score={story.importance} />
                </div>

                <div className="px-4 py-3 space-y-3">
                  {/* Summary */}
                  {story.summary && (
                    <div className="border-l-4 border-[#1B3A5C] pl-3">
                      <p className="text-editorial-text text-sm leading-relaxed">{story.summary}</p>
                    </div>
                  )}

                  {/* Industry insight */}
                  {story.insight && (
                    <div className="bg-amber-50 border border-amber-200 rounded px-3 py-2">
                      <span className="text-[10px] font-black uppercase tracking-editorial text-[#E85D04] block mb-1">
                        對{story.role ? ` ${story.role} ` : '你'}的意義
                      </span>
                      <p className="text-editorial-text text-sm leading-relaxed">{story.insight}</p>
                    </div>
                  )}

                  {/* Topics + source */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {story.topics?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {story.topics.map((t) => (
                          <span key={t} className="text-[10px] font-bold uppercase tracking-editorial bg-[#1B3A5C]/10 text-[#1B3A5C] px-2 py-0.5">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {story.url && (
                      <a
                        href={story.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#1B3A5C] hover:text-[#E85D04] transition-colors font-semibold"
                      >
                        <ExternalLink size={10} />
                        原始來源
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {/* Footer / closing editorial sections (決策背景, 行動建議) */}
        {blocks.filter(b => b.type === 'footer').map((block, i) => {
          const lines = block.text.split('\n').filter(Boolean)
          const heading = lines[0]
          const body = lines.slice(1).join('\n')
          return (
            <div key={`footer-${i}`} className="border-t border-editorial-border mt-5 pt-5">
              {heading && (
                <p className="text-xs font-black uppercase tracking-editorial text-[#1B3A5C] mb-2">{heading}</p>
              )}
              {body && (
                <div className="text-editorial-text text-sm leading-[1.8] whitespace-pre-wrap">{body}</div>
              )}
            </div>
          )
        })}
      </div>

      {/* Email footer */}
      <div className="bg-gray-50 border-t border-editorial-border px-6 py-4 text-center">
        <p className="text-[11px] text-editorial-muted">
          © 2026 Curated Media · 每週一發送 ·{' '}
          <span className="text-[#1B3A5C] font-semibold cursor-pointer hover:underline">管理訂閱設定</span>
        </p>
      </div>
    </div>
  )
}
