import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink, ArrowLeft, Shield, Globe, FileText } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/shared/Footer'
import TopicTag from '@/components/shared/TopicTag'
import ArticleVisual from '@/components/article/ArticleVisual'
import RelatedArticles from '@/components/article/RelatedArticles'
import ReadingProgressBar from '@/components/article/ReadingProgressBar'
import ArticleContent from '@/components/article/ArticleContent'
import { adaptArticle, adaptArticles } from '@/utils/articleAdapter'
import { getContentTypeLabel } from '@/utils/contentTypes'
import { IMPORTANCE_COLORS, formatDate, REGION_LABELS } from '@/utils/topicColors'
import { getArticle, getArticles } from '@/lib/server-api'
import { buildArticleJsonLd, buildArticleMetadata } from '@/lib/seo'

const LANG_LABELS = {
  en: '英文', zh: '中文', ja: '日文', ko: '韓文',
  th: '泰文', hi: '印地文', de: '德文', fr: '法文',
}

export const revalidate = 300

const TRUST_CONFIG = {
  high: { label: '高可信度', color: '#16a34a', icon: '●●●' },
  medium: { label: '中等可信度', color: '#d97706', icon: '●●○' },
  low: { label: '待核實', color: '#dc2626', icon: '●○○' },
}



export async function generateMetadata({ params }) {
  try {
    const { id } = await params
    const article = adaptArticle(await getArticle(id, { revalidate: 300 }))
    if (!article) {
      return {
        title: '找不到此文章 | Curated Media',
      }
    }
    return buildArticleMetadata(article)
  } catch {
    return {
      title: 'Curated Media',
    }
  }
}

export default async function ArticlePage({ params }) {
  const { id } = await params
  const article = adaptArticle(await getArticle(id, { revalidate: 300 }))

  if (!article) {
    notFound()
  }

  const allArticles = adaptArticles(await getArticles({ limit: 20 }, { revalidate: 300 }))
  const trust = TRUST_CONFIG[article.trust_level] || TRUST_CONFIG.medium
  const importance = IMPORTANCE_COLORS[article.importance_level] || IMPORTANCE_COLORS.medium
  const jsonLd = buildArticleJsonLd(article)
  const contentTypeLabel = getContentTypeLabel(article)

  return (
    <div className="min-h-screen bg-editorial-bg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <ReadingProgressBar />
      <Navbar />

      <div className="bg-[#1B3A5C] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-blue-300 text-xs tracking-editorial uppercase hover:text-white transition-colors mb-6"
          >
            <ArrowLeft size={12} />
            返回首頁
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <TopicTag topic={article.topic} size="lg" />
            {contentTypeLabel && (
              <span className="inline-block bg-[#E85D04] text-white text-xs font-bold px-2.5 py-1 rounded">
                {contentTypeLabel}
              </span>
            )}
            {article.source_region && REGION_LABELS[article.source_region] && (
              <span className="inline-flex items-center gap-1 bg-white/15 text-blue-100 text-xs font-medium px-2.5 py-1 rounded">
                <Globe size={11} />
                {REGION_LABELS[article.source_region]}
              </span>
            )}
            <span className="flex items-center gap-1 text-xs" style={{ color: trust.color }}>
              <Shield size={12} />
              {trust.label} {trust.icon}
            </span>

            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: importance.dot }}
              title={importance.label}
            />
          </div>

          <h1 className="text-3xl sm:text-4xl font-black leading-tight mb-4">{article.title}</h1>

          <div className="flex items-center gap-2 mb-4">
            <div className="h-0.5 w-12 bg-[#E85D04]" />
          </div>

          {article.subtitle && (
            <p className="text-xl leading-relaxed text-blue-100 mb-5 max-w-3xl">
              {article.subtitle}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-blue-200 text-sm">
            <span>{formatDate(article.created_date)}</span>
            {article.author && <span>作者：{article.author}</span>}
            {article.source_name && <span>來源：{article.source_name}</span>}
            {article.source_lang && article.source_lang !== 'zh' && LANG_LABELS[article.source_lang] && (
              <span className="text-blue-300">原文：{LANG_LABELS[article.source_lang]}</span>
            )}
            {article.read_time_minutes && <span>{article.read_time_minutes} 分鐘閱讀</span>}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        {/* 來源版權聲明 — 對外必要法遵標示 */}
        <div className="mb-6 flex items-start gap-2 rounded border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-700">
          <span className="mt-0.5 flex-shrink-0 font-bold">ⓘ</span>
          <span>
            本文為 AI 輔助改寫摘要，原始報導版權屬原始媒體所有。
            {article.source_url && (
              <>
                {' 原始來源：'}
                <a href={article.source_url} target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-900">
                  {article.source_name || article.source || '閱讀原文'}
                </a>
              </>
            )}
            {' 本站圖片由 AI 生成，不含受版權保護之素材。'}
          </span>
        </div>

        <ArticleVisual article={article} aspect="aspect-[16/9]" showCaption className="mb-10" />

        {article.deck && (
          <p className="mb-8 border-l-4 border-[#1B3A5C] bg-blue-50 px-5 py-4 text-lg font-semibold leading-relaxed text-editorial-text">
            {article.deck}
          </p>
        )}

        {Array.isArray(article.key_points) && article.key_points.length > 0 && (
          <section className="mb-10 border-y-2 border-editorial-text py-6">
            <div className="text-xs font-black uppercase tracking-editorial text-[#E85D04] mb-4">
              快速掌握
            </div>
            <ul className="space-y-3">
              {article.key_points.map((point, index) => (
                <li key={point} className="flex gap-3 text-editorial-text">
                  <span className="font-black text-[#E85D04]">{index + 1}</span>
                  <span className="leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {article.summary && (
          <div className="border-l-4 border-[#E85D04] pl-6 py-2 mb-8 bg-orange-50">
            <div className="text-xs font-black tracking-editorial uppercase text-[#E85D04] mb-2">摘要</div>
            <p className="text-editorial-text font-medium leading-relaxed">{article.summary}</p>
          </div>
        )}

        <ArticleContent content={article.content} />

        {article.taiwan_angle && (
          <div className="my-8 border-2 border-[#E85D04] bg-orange-50 p-6 rounded">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">🇹🇼</span>
              <span className="text-sm font-black uppercase tracking-editorial text-[#E85D04]">
                台灣觀點
              </span>
            </div>
            <p className="leading-relaxed text-editorial-text">{article.taiwan_angle}</p>
          </div>
        )}

        {(article.why_it_matters || article.big_picture || article.what_to_watch) && (
          <section className="my-10 grid grid-cols-1 gap-4">
            {article.why_it_matters && (
              <div className="border border-editorial-border bg-white p-5">
                <div className="text-xs font-black uppercase tracking-editorial text-[#E85D04] mb-2">
                  Why it matters
                </div>
                <p className="leading-relaxed text-editorial-text">{article.why_it_matters}</p>
              </div>
            )}
            {article.big_picture && (
              <div className="border border-editorial-border bg-white p-5">
                <div className="text-xs font-black uppercase tracking-editorial text-[#1B3A5C] mb-2">
                  The big picture
                </div>
                <p className="leading-relaxed text-editorial-text">{article.big_picture}</p>
              </div>
            )}
            {article.what_to_watch && (
              <div className="border border-editorial-border bg-white p-5">
                <div className="text-xs font-black uppercase tracking-editorial text-editorial-muted mb-2">
                  What to watch
                </div>
                <p className="leading-relaxed text-editorial-text">{article.what_to_watch}</p>
              </div>
            )}
          </section>
        )}

        {Array.isArray(article.source_quotes) && article.source_quotes.length > 0 && (
          <section className="my-10 border border-blue-200 bg-blue-50 rounded-lg p-6">
            <div className="flex items-center gap-2 mb-4">
              <FileText size={16} className="text-[#1B3A5C]" />
              <h3 className="text-sm font-black uppercase tracking-editorial text-[#1B3A5C]">
                來源引用追溯 ({article.source_quotes.length} 項)
              </h3>
            </div>
            <ul className="space-y-3">
              {article.source_quotes.map((sq, idx) => (
                <li key={idx} className="flex gap-3 text-sm">
                  <span className="font-bold text-[#1B3A5C] mt-0.5 flex-shrink-0">{idx + 1}.</span>
                  <div>
                    <p className="text-editorial-text leading-relaxed">「{sq.quote}」</p>
                    <a
                      href={sq.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:underline mt-1 inline-flex items-center gap-1"
                    >
                      <ExternalLink size={10} />
                      {sq.source_title || '原始來源'}
                      {sq.confidence && <span className="text-blue-400 ml-1">({sq.confidence}% 匹配)</span>}
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}



        {article.source_url && (
          <div className="mt-10 pt-6 border-t-2 border-editorial-text">
            <a
              href={article.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#1B3A5C] text-white px-6 py-3 font-bold tracking-editorial uppercase text-sm hover:bg-[#0f2540] transition-colors"
            >
              <ExternalLink size={14} />
              原始來源 →
            </a>
          </div>
        )}

        <div className="mt-8 flex items-center gap-3">
          <button className="border-2 border-editorial-text text-editorial-text px-6 py-2.5 text-sm font-bold tracking-editorial uppercase hover:bg-editorial-text hover:text-white transition-colors">
            儲存文章
          </button>
          <button className="border border-editorial-border text-editorial-muted px-6 py-2.5 text-sm font-bold tracking-editorial uppercase hover:border-editorial-text hover:text-editorial-text transition-colors">
            略過
          </button>
        </div>
      </div>

      <RelatedArticles articles={allArticles} currentId={id} />
      <Footer />
    </div>
  )
}
