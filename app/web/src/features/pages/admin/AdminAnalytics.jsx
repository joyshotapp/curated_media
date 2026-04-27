'use client'

import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import AdminLayout from '@/components/admin/AdminLayout'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'
import { getArticleReviewState, isArticlePublished } from '@/utils/articleStatus'
import {
  AdminPageHeader,
  AdminPageGuide,
  AdminStatCard,
  AdminSection,
  AdminEmptyState,
  AdminLinkButton,
} from '@/components/admin/AdminUI'
import { admin, articles as articlesApi, newsletters as nlApi } from '@/api/client'
import {
  TrendingUp, Users, Mail, Eye, BarChart2, BookOpen,
  Star, Clock, ChevronRight, Activity, Target, Zap, ArrowUp, ArrowDown
} from 'lucide-react'

function inRange(iso, range) {
  if (range === 'all' || !iso) return true
  const days = range === '7d' ? 7 : 30
  return Date.now() - new Date(iso).getTime() <= days * 24 * 60 * 60 * 1000
}

// ── Mini bar chart ────────────────────────────────────────────────────────────

function MiniBar({ value, max, color = '#E85D04' }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-[11px] text-gray-500 w-8 text-right">{Math.round(pct)}%</span>
    </div>
  )
}

// ── KPI card ──────────────────────────────────────────────────────────────────

function KpiCard({ icon: Icon, label, value, sub, color, trend }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center`} style={{ backgroundColor: `${color}15` }}>
          <Icon size={16} style={{ color }} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-0.5 text-[11px] font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
            {trend >= 0 ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div className="text-[26px] font-black text-gray-900 leading-none mb-1">{value}</div>
      <div className="text-[12px] font-semibold text-gray-700">{label}</div>
      {sub && <div className="text-[11px] text-gray-400 mt-0.5">{sub}</div>}
    </div>
  )
}

// ── Topic performance bar ──────────────────────────────────────────────────────

function TopicPerformanceRow({ topic, count, maxCount, score }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[12px] text-gray-700 w-20 truncate flex-shrink-0">{topic}</span>
      <div className="flex-1">
        <MiniBar value={count} max={maxCount} color="#E85D04" />
      </div>
      <span className="text-[11px] text-gray-500 w-8 flex-shrink-0">{count}篇</span>
      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${
        score >= 8 ? 'bg-red-50 text-red-600' :
        score >= 6 ? 'bg-orange-50 text-orange-600' :
                     'bg-gray-100 text-gray-500'
      }`}>{score.toFixed(1)}</span>
    </div>
  )
}

// ── Article performance table ──────────────────────────────────────────────────

function ArticleTable({ articles }) {
  const sorted = [...articles]
    .sort((a, b) => (b.importance_score || 0) - (a.importance_score || 0))
    .slice(0, 10)

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="text-left border-b border-gray-100">
            <th className="pb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 pr-4">#</th>
            <th className="pb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">標題</th>
            <th className="pb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 text-right pl-4">重要度</th>
            <th className="pb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 text-right pl-4 hidden md:table-cell">狀態</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((article, i) => {
            const topicsArr = Array.isArray(article.topics)
              ? article.topics
              : (article.topics || '').split(',').map(t => t.trim()).filter(Boolean)
            const articleState = getArticleReviewState(article)
            return (
              <tr key={article.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="py-2.5 pr-4">
                  <span className="text-[11px] text-gray-400 font-mono">{i + 1}</span>
                </td>
                <td className="py-2.5">
                  <div className="text-[12.5px] font-semibold text-gray-800 line-clamp-1">{article.title}</div>
                  {topicsArr.length > 0 && (
                    <div className="flex gap-1 mt-0.5">
                      {topicsArr.slice(0, 3).map(t => (
                        <span key={t} className="text-[9.5px] text-gray-400">{t}</span>
                      ))}
                    </div>
                  )}
                </td>
                <td className="py-2.5 pl-4 text-right">
                  <span className={`text-[12px] font-black ${
                    (article.importance_score || 0) >= 8 ? 'text-red-600' :
                    (article.importance_score || 0) >= 6 ? 'text-orange-500' :
                    'text-gray-600'
                  }`}>
                    {article.importance_score || 5}
                  </span>
                  <span className="text-[10px] text-gray-400">/10</span>
                </td>
                <td className="py-2.5 pl-4 hidden md:table-cell text-right">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    articleState === 'published' ? 'bg-emerald-100 text-emerald-700' :
                    articleState === 'approved' || articleState === 'pending_review' ? 'bg-amber-100 text-amber-700' :
                                                     'bg-gray-100 text-gray-500'
                  }`}>
                    {articleState === 'published' ? '已發布' :
                     articleState === 'approved' || articleState === 'pending_review' ? '待核准' : '草稿'}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ── Reader profile breakdown ───────────────────────────────────────────────────

function ReaderBreakdown({ readers }) {
  // Group by industry
  const industryMap = {}
  readers.forEach(r => {
    const k = r.industry || '未知'
    industryMap[k] = (industryMap[k] || 0) + 1
  })
  const industries = Object.entries(industryMap).sort((a, b) => b[1] - a[1])
  const maxCount = industries[0]?.[1] || 1

  // Group by expertise
  const expertiseMap = {}
  readers.forEach(r => {
    const k = r.expertise_level || '未知'
    expertiseMap[k] = (expertiseMap[k] || 0) + 1
  })

  const labelMap = { beginner: '入門', intermediate: '中階', advanced: '進階', expert: '專家' }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div>
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3">產業分布</h4>
        <div className="space-y-2">
          {industries.slice(0, 6).map(([industry, count]) => (
            <div key={industry} className="flex items-center gap-2">
              <span className="text-[12px] text-gray-700 w-24 truncate">{industry}</span>
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E85D04] rounded-full"
                  style={{ width: `${(count / maxCount) * 100}%` }}
                />
              </div>
              <span className="text-[11px] text-gray-500 w-6 text-right">{count}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3">專業程度</h4>
        <div className="space-y-2">
          {Object.entries(expertiseMap).map(([level, count]) => (
            <div key={level} className="flex items-center gap-2">
              <span className="text-[12px] text-gray-700 w-14">{labelMap[level] || level}</span>
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full"
                  style={{ width: `${(count / readers.length) * 100}%` }}
                />
              </div>
              <span className="text-[11px] text-gray-500 w-6 text-right">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AdminAnalytics() {
  const [range, setRange] = useState('7d')
  const { data: kpiData, isFetched: kpiFetched } = useQuery({
    queryKey: ['kpi'],
    queryFn: () => admin.kpi(),
  })
  const { data: artData, isFetched: artFetched } = useQuery({
    queryKey: ['articles'],
    queryFn: () => articlesApi.list(),
  })
  const { data: nlData, isFetched: nlFetched } = useQuery({
    queryKey: ['newsletters'],
    queryFn: () => nlApi.list(),
  })
  const { data: readersData, isFetched: readersFetched } = useQuery({
    queryKey: ['admin-readers'],
    queryFn: () => admin.readers(),
  })
  const { data: dashData, isFetched: dashFetched } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => admin.dashboard(),
  })

  const allArticles  = artData?.items  || []
  const readers   = readersData?.items || []
  const allNewsletters = nlData?.items || []
  const articles = allArticles.filter((article) => inRange(article.published_at || article.updated_at || article.created_at, range))
  const newsletters = allNewsletters.filter((newsletter) => inRange(newsletter.sent_at || newsletter.updated_at || newsletter.created_at, range))

  const publishedCount = articles.filter((article) => isArticlePublished(article)).length
  const sentNewsletters = newsletters.filter(n => n.sent_at)
  const avgScore = articles.length
    ? (articles.reduce((s, a) => s + (a.importance_score || 5), 0) / articles.length).toFixed(1)
    : '—'

  // Topic analysis
  const topicMap = {}
  articles.forEach(a => {
    const topics = Array.isArray(a.topics)
      ? a.topics
      : (a.topics || '').split(',').map(t => t.trim()).filter(Boolean)
    topics.forEach(t => {
      if (!topicMap[t]) topicMap[t] = { count: 0, scores: [] }
      topicMap[t].count++
      if (a.importance_score) topicMap[t].scores.push(a.importance_score)
    })
  })
  const topicList = Object.entries(topicMap)
    .map(([topic, data]) => ({
      topic,
      count: data.count,
      avgScore: data.scores.length ? data.scores.reduce((a, b) => a + b, 0) / data.scores.length : 5,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
  const maxTopicCount = topicList[0]?.count || 1

  // Email KPIs from kpi endpoint
  const openRate   = kpiData?.open_rate   ?? null
  const clickRate  = kpiData?.click_rate  ?? null
  const saveRate   = kpiData?.save_rate   ?? null
  const deliveries = kpiData?.total_sent  ?? dashData?.delivery_count ?? 0

  if (!kpiFetched || !artFetched || !nlFetched || !readersFetched || !dashFetched) {
    return (
      <AdminLayout>
        <AdminPageSkeleton statCount={4} sectionCount={3} />
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="p-6 max-w-[1100px] mx-auto">
        <AdminPageHeader
          title="數據室"
          description={`${range === '7d' ? '近 7 天' : range === '30d' ? '近 30 天' : '全期間'}共有 ${articles.length} 篇相關文章、${sentNewsletters.length} 份已發電子報。數字看完後，可直接回到文章庫或電子報台採取行動。`}
          actions={(
            <div className="flex items-center gap-1 rounded-lg bg-gray-100 p-1">
              {[
                { id: '7d', label: '近 7 天' },
                { id: '30d', label: '近 30 天' },
                { id: 'all', label: '全部' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setRange(item.id)}
                  className={`rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    range === item.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        />

        <AdminPageGuide storageKey="analytics" title="數據室：用數字了解你的內容表現">
          這裡匯集平台的核心指標，幫助你回答三個問題：<strong>讀者喜歡什麼？哪些主題最熱門？電子報效果如何？</strong>
          <br /><br />
          右上角可以切換時間範圍（近 7 天 / 近 30 天 / 全部），讓你比較不同時期的表現趨勢。「主題熱度」圖表直接反映你的選題是否對路，「重要度排行」讓你知道哪些文章最具分量。
          <br />
          這一頁純粹是閱讀與參考，不需要做任何操作。看完數字後，若想採取行動，可以直接點下方的快速連結回到「文章庫」或「電子報台」。
        </AdminPageGuide>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 mb-8">
          <AdminStatCard icon={BookOpen} label="文章總數" value={articles.length} hint={`${publishedCount} 篇已發布，可回文章庫檢視細節。`} accent="orange" />
          <AdminStatCard icon={Users} label="讀者人數" value={readers.length} hint="目前已建立讀者輪廓的人數。" accent="blue" />
          <AdminStatCard icon={Mail} label="電子報發出" value={sentNewsletters.length} hint={`同期間仍有 ${Math.max(newsletters.length - sentNewsletters.length, 0)} 份草稿未送出。`} accent="emerald" />
          <AdminStatCard icon={Star} label="平均重要度" value={avgScore} hint="滿分 10 分，用來觀察本期選材密度。" accent="amber" />
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* Email performance */}
          <AdminSection
            icon={Mail}
            title="電子報成效"
            description="開信、點擊與儲存率目前仍採累積 KPI；若要調整本期內容，建議直接回電子報台編修草稿。"
            action={<AdminLinkButton href="/admin/newsletter-desk">前往電子報台</AdminLinkButton>}
          >
            {deliveries === 0 ? (
              <AdminEmptyState
                icon={Mail}
                title="尚無發送記錄"
                description="先到電子報台產生草稿並完成發送，這裡才會開始累積開信與點擊表現。"
                compact
              />
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[12px] text-gray-600">開信率</span>
                    <span className="text-[12px] font-bold text-gray-800">
                      {openRate !== null ? `${(openRate * 100).toFixed(1)}%` : '—'}
                    </span>
                  </div>
                  <MiniBar value={openRate ?? 0} max={1} color="#E85D04" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[12px] text-gray-600">點擊率</span>
                    <span className="text-[12px] font-bold text-gray-800">
                      {clickRate !== null ? `${(clickRate * 100).toFixed(1)}%` : '—'}
                    </span>
                  </div>
                  <MiniBar value={clickRate ?? 0} max={1} color="#6366F1" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[12px] text-gray-600">儲存率</span>
                    <span className="text-[12px] font-bold text-gray-800">
                      {saveRate !== null ? `${(saveRate * 100).toFixed(1)}%` : '—'}
                    </span>
                  </div>
                  <MiniBar value={saveRate ?? 0} max={1} color="#10B981" />
                </div>
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[11px] text-gray-400">總發送數</span>
                  <span className="text-[13px] font-bold text-gray-700">{deliveries}</span>
                </div>
              </div>
            )}
          </AdminSection>

          {/* Topic performance */}
          <AdminSection
            icon={TrendingUp}
            title="主題熱度"
            description="看哪些主題在目前區間內密集出現，並對照平均重要度判斷是否值得繼續追。"
            action={<AdminLinkButton href="/admin/agenda" tone="soft">回到選題局</AdminLinkButton>}
          >
            {topicList.length === 0 ? (
              <AdminEmptyState
                icon={Target}
                title="暫無主題資料"
                description="這個時間區間內還沒有足夠文章可分析主題熱度。"
                compact
              />
            ) : (
              <div className="space-y-2.5">
                {topicList.map(item => (
                  <TopicPerformanceRow
                    key={item.topic}
                    topic={item.topic}
                    count={item.count}
                    maxCount={maxTopicCount}
                    score={item.avgScore}
                  />
                ))}
              </div>
            )}
          </AdminSection>
        </div>

        {/* Top articles */}
        <AdminSection
          icon={Star}
          title="重要度排行 Top 10"
          description="可用來快速回到文章庫，補看高價值稿件是否已核准、發布或還卡在某個流程。"
          action={<AdminLinkButton href="/admin/articles">前往文章庫</AdminLinkButton>}
          className="mb-6"
        >
          {articles.length === 0 ? (
            <AdminEmptyState
              icon={BookOpen}
              title="暫無文章"
              description="這個時間區間沒有文章資料，因此無法產出排行。"
              compact
            />
          ) : (
            <ArticleTable articles={articles} />
          )}
        </AdminSection>

        {/* Reader breakdown */}
        {readers.length > 0 && (
          <AdminSection
            icon={Users}
            title="讀者輪廓"
            description="讀者輪廓是長期資料，不隨上方時間區間切換。可用來判斷接下來內容該偏策略、技術還是產業解讀。"
            action={<AdminLinkButton href="/admin/readers" tone="soft">前往讀者管理</AdminLinkButton>}
          >
            <ReaderBreakdown readers={readers} />
          </AdminSection>
        )}
      </div>
    </AdminLayout>
  )
}
