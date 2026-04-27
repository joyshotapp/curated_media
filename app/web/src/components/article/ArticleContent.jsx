'use client'

import { useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

function extractHeadings(markdown) {
  const headings = []
  const lines = (markdown || '').split('\n')
  for (const line of lines) {
    const match = line.match(/^##\s+(.+)$/)
    if (match) {
      const text = match[1].trim()
      const id = text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
      headings.push({ id, text })
    }
  }
  return headings
}

function TableOfContents({ headings }) {
  if (!headings.length) return null
  return (
    <nav className="mb-8 border border-editorial-border bg-gray-50 p-5 rounded">
      <div className="text-xs font-black uppercase tracking-editorial text-[#1B3A5C] mb-3">
        目錄
      </div>
      <ul className="space-y-2">
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              className="text-sm text-[#1B3A5C] hover:text-[#E85D04] transition-colors leading-relaxed"
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

const markdownComponents = {
  h2: ({ children }) => {
    const text = typeof children === 'string' ? children : String(children)
    const id = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
    return (
      <h2
        id={id}
        className="text-xl font-black text-[#1B3A5C] mt-10 mb-4 pb-2 border-b border-editorial-border scroll-mt-24"
      >
        {children}
      </h2>
    )
  },
  h3: ({ children }) => (
    <h3 className="text-lg font-bold text-editorial-text mt-6 mb-3">{children}</h3>
  ),
  p: ({ children }) => (
    <p className="mb-6 leading-[1.85] text-editorial-text">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="font-bold text-[#1B3A5C]">{children}</strong>
  ),
  ul: ({ children }) => (
    <ul className="mb-6 space-y-2 list-disc pl-6 text-editorial-text">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-6 space-y-2 list-decimal pl-6 text-editorial-text">{children}</ol>
  ),
  li: ({ children }) => (
    <li className="leading-[1.75]">{children}</li>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-[#E85D04] bg-orange-50 px-5 py-3 mb-6 italic text-editorial-muted">
      {children}
    </blockquote>
  ),
  hr: () => (
    <hr className="my-8 border-t-2 border-editorial-border" />
  ),
}

export default function ArticleContent({ content }) {
  const headings = useMemo(() => extractHeadings(content), [content])
  const hasMarkdownStructure = /^##\s+/m.test(content || '')

  if (!hasMarkdownStructure) {
    return (
      <div className="prose prose-lg max-w-none text-editorial-text" style={{ fontSize: '1.05rem' }}>
        {(content || '')
          .split(/\n\n+/)
          .map((block) => block.trim())
          .filter(Boolean)
          .map((paragraph, index) => (
            <p key={index} className="mb-6 leading-[1.85]">
              {paragraph}
            </p>
          ))}
      </div>
    )
  }

  return (
    <div>
      <TableOfContents headings={headings} />
      <div className="prose prose-lg max-w-none" style={{ fontSize: '1.05rem' }}>
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
          {content}
        </ReactMarkdown>
      </div>
    </div>
  )
}
