'use client'

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import AdminLayout from '@/components/admin/AdminLayout'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'
import { isArticlePublished } from '@/utils/articleStatus'
import {
  AdminPageHeader,
  AdminPageGuide,
  AdminStatCard,
  AdminEmptyState,
  AdminErrorBanner,
} from '@/components/admin/AdminUI'
import { articles as articlesApi } from '@/api/client'
import ArticleReviewModal from '@/components/admin/ArticleReviewModal'
import {
  Radar, PenLine, ShieldCheck, Clock, CheckCircle2,
  ChevronRight, ExternalLink, Search,
  RefreshCw, ArrowRight, Layers, Sparkles, Wand2, Loader2, BookOpen
} from 'lucide-react'

// ── Stage definitions ─────────────────────────────────────────────────────────

const STAGES = [
  {
    id: 'scout',
    label: '情報員偵測',
    sublabel: 'Scout',
    description: '仍在看訊號、尚未決定是否值得成稿。',
    icon: Radar,
    color: '#6366F1',
    bg: 'bg-indigo-50',
    border: 'border-indigo-200',
    headerBg: 'bg-indigo-600',
    filter: (a) => !hasEditorialDraft(a) && a.review_status === 'draft' && (a.importance_score || 5) < 6,
  },
  {
    id: 'writing',
    label: '撰稿中',
    sublabel: 'Writer',
    description: '值得成稿的題目，正等待寫稿 Agent 進版。',
    icon: PenLine,
    color: '#F59E0B',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    headerBg: 'bg-amber-500',
    filter: (a) => !hasEditorialDraft(a) && a.review_status === 'draft' && (a.importance_score || 5) >= 6,
  },
  {
    id: 'review',
    label: '品質審查',
    sublabel: 'Fact-Checker',
    description: '已產出成稿，正在等待事實核查或補件。',
    icon: ShieldCheck,
    color: '#3B82F6',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    headerBg: 'bg-blue-600',
    filter: (a) => hasEditorialDraft(a) && a.review_status === 'draft',
  },
  {
    id: 'pending',
    label: '待總編輯核准',
    sublabel: 'Editor-in-Chief',
    description: '已過基本機器流程，等總編最後拍板。',
    icon: Clock,
    color: '#E85D04',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    headerBg: 'bg-[#E85D04]',
    filter: (a) => a.review_status === 'pending_review' || a.review_status === 'approved',
  },
  {
    id: 'published',
    label: '已出版',
    sublabel: 'Live',
    description: '已對外上線，可回頭追表現與延伸題。',
    icon: CheckCircle2,
    color: '#10B981',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    headerBg: 'bg-emerald-600',
    filter: (a) => isArticlePublished(a),
  },
]

// Since articles don't have granular pipeline stages in the DB, we distribute
// them across stages based on status + importance_score for realistic simulation.
function assignStage(article) {
  for (const stage of STAGES) {
    if (stage.filter(article)) return stage.id
  }
  // fallback: anything with ready status goes to review
  if (article.status === 'ready') return 'review'
  return 'scout'
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function hasEditorialDraft(article) {
  return Boolean(
    article?.subtitle ||
    article?.deck ||
    (Array.isArray(article?.key_points) && article.key_points.length > 0) ||
    /^##\s+/m.test(article?.full_text || '')
  )
}

function timeAgo(iso) {
  if (!iso) return '—'
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return '剛剛'
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  return `${Math.floor(h / 24)}d`
}

// ── Editorial review badge ────────────────────────────────────────────────────

function EditorialBadge({ review }) {
  if (!review || review.status !== 'done') return null
  const { verdict, overall_score } = review
  const cfg = verdict === 'pass'
    ? { label: `品審 ${overall_score}分`, cls: 'bg-emerald-50 text-emerald-700' }
    : verdict === 'revision_needed'
    ? { label: `品審 ${overall_score}分`, cls: 'bg-amber-50 text-amber-700' }
    : { label: `品審 ${overall_score}分`, cls: 'bg-red-50 text-red-600' }
  return (
    <span className={`inline-flex items-center gap-0.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded ${cfg.cls}`}>
      <Wand2 size={8} />
      {cfg.label}
    </span>
  )
}

// ── Article card ──────────────────────────────────────────────────────────────

function StoryCard({ article, stageId, onMoveForward, onApprove, onReject, onEditorialReview }) {
  const [reviewLoading, setReviewLoading] = React.useState(false)
  const [showReviewModal, setShowReviewModal] = React.useState(false)
  const topicsArr = Array.isArray(article.topics)
    ? article.topics
    : (article.topics || '').split(',').map(t => t.trim()).filter(Boolean)

  const isPending = stageId === 'pending'
  const isPublished = stageId === 'published'
  const isReview = stageId === 'review'
  const editorialReview = article.editorial_review || null
  const hasEditorialReviewDone = editorialReview?.status === 'done'

  async function handleEditorialReview() {
    setReviewLoading(true)
    try {
      await onEditorialReview(article.id)
    } finally {
      setReviewLoading(false)
    }
  }

  return (
    <div className={`bg-white rounded-lg border ${
      isPending ? 'border-orange-200 shadow-orange-100' : 'border-gray-200'
    } shadow-sm hover:shadow-md transition-shadow p-3 group`}>
      {/* Score + time */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
            article.importance_score >= 8
              ? 'bg-red-50 text-red-600'
              : article.importance_score >= 6
                ? 'bg-orange-50 text-orange-600'
                : 'bg-gray-100 text-gray-500'
          }`}>
            重要度 {article.importance_score || 5}
          </span>
          <EditorialBadge review={editorialReview} />
        </div>
        <span className="text-[10px] text-gray-400 flex-shrink-0">{timeAgo(article.created_at)}</span>
      </div>

      {/* Title */}
      <p className="text-[12.5px] font-semibold text-gray-800 leading-snug mb-2 line-clamp-2">
        {article.title}
      </p>

      {article.summary && (
        <p className="mb-2 line-clamp-2 text-[11px] leading-relaxed text-gray-500">
          {article.summary}
        </p>
      )}

      {/* Topics */}
      {topicsArr.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {topicsArr.slice(0, 3).map(t => (
            <span key={t} className="text-[9.5px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">
              {t}
            </span>
          ))}
        </div>
      )}

      {/* Editorial review suggestions preview (review/pending stage only) */}
      {hasEditorialReviewDone && editorialReview.suggestions?.length > 0 && (isReview || isPending) && (
        <div className="mb-2 bg-amber-50 rounded p-2 border border-amber-100">
          <p className="text-[9.5px] font-bold text-amber-700 mb-1">品質審查建議</p>
          <p className="text-[10px] text-amber-700 line-clamp-2">
            {editorialReview.suggestions[0].issue}
          </p>
        </div>
      )}

      {/* Source + time */}
      <div className="mb-2">
        <p className="text-[10px] text-gray-400">
          更新：{timeAgo(article.updated_at || article.created_at)}
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-1.5 mt-2 pt-2 border-t border-gray-100 flex-wrap">
        {article.url && article.url.startsWith('http') && (
          <a
            href={article.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-gray-600"
          >
            <ExternalLink size={10} />
            原文
          </a>
        )}

        {/* Editorial review button — shown in review stage */}
        {isReview && !isPublished && (
          <button
            onClick={handleEditorialReview}
            disabled={reviewLoading}
            title={hasEditorialReviewDone ? '重新品質審查' : '送交 DeepSeek 品質審查'}
            className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded font-semibold transition-colors ${
              hasEditorialReviewDone
                ? 'bg-violet-50 text-violet-600 hover:bg-violet-100'
                : 'bg-violet-100 text-violet-700 hover:bg-violet-200'
            }`}
          >
            {reviewLoading
              ? <Loader2 size={10} className="animate-spin" />
              : <Wand2 size={10} />
            }
            {hasEditorialReviewDone ? '重審' : '品審'}
          </button>
        )}

        {/* 待核准：先閱讀再決定；其他階段：直接推進 */}
        {!isPublished && !isPending && (
          <button
            onClick={() => onMoveForward(article, stageId)}
            className="ml-auto flex items-center gap-1 text-[10px] px-2 py-1 rounded font-semibold transition-colors bg-gray-100 text-gray-600 hover:bg-gray-200"
          >
            推進
            <ArrowRight size={10} />
          </button>
        )}

        {isPending && article.review_status !== 'approved' && (
          <button
            onClick={() => setShowReviewModal(true)}
            className="ml-auto flex items-center gap-1 text-[10px] px-2 py-1 rounded font-semibold transition-colors bg-[#E85D04] text-white hover:bg-[#d44f00]"
          >
            <BookOpen size={10} />
            閱讀·核准
          </button>
        )}

        {isPending && article.review_status === 'approved' && (
          <button
            onClick={() => onApprove(article.id)}
            className="ml-auto flex items-center gap-1 text-[10px] px-2 py-1 rounded font-semibold transition-colors bg-[#E85D04] text-white hover:bg-[#d44f00]"
          >
            發布
            <ArrowRight size={10} />
          </button>
        )}
      </div>

      {/* Article review modal */}
      {showReviewModal && (
        <ArticleReviewModal
          article={article}
          onApprove={(id) => { onApprove(id); setShowReviewModal(false) }}
          onReject={(id) => { onReject(id); setShowReviewModal(false) }}
          onClose={() => setShowReviewModal(false)}
        />
      )}
    </div>
  )
}

// ── Column ────────────────────────────────────────────────────────────────────

function KanbanColumn({ stage, articles, onMoveForward, onApprove, onReject, onEditorialReview }) {
  const Icon = stage.icon
  const reviewedCount = stage.id === 'review'
    ? articles.filter(a => a.editorial_review?.status === 'done').length
    : 0

  return (
    <div className="flex flex-col min-w-[220px] max-w-[220px]">
      {/* Column header */}
      <div className={`${stage.headerBg} text-white rounded-t-xl px-3 py-2.5 flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <Icon size={13} />
          <div>
            <div className="text-[11px] font-bold leading-none">{stage.label}</div>
            <div className="text-[9px] opacity-70 mt-0.5">{stage.sublabel}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {stage.id === 'review' && reviewedCount > 0 && (
            <span className="text-[9px] bg-white/30 rounded px-1.5 py-0.5 flex items-center gap-0.5">
              <Wand2 size={8} />{reviewedCount}
            </span>
          )}
          <span className="text-[11px] font-black bg-white/20 rounded-full w-5 h-5 flex items-center justify-center">
            {articles.length}
          </span>
        </div>
      </div>

      {/* Cards */}
      <div className={`flex-1 ${stage.bg} border-x border-b ${stage.border} rounded-b-xl p-2 space-y-2 min-h-[200px]`}>
        {articles.length === 0 ? (
          <div className="rounded-lg border border-white/60 bg-white/80 px-3 py-6 text-center">
            <div className="text-[11px] font-semibold text-gray-600">目前沒有卡片</div>
            <div className="mt-1 text-[10px] leading-relaxed text-gray-400">
              {stage.description}
            </div>
          </div>
        ) : (
          articles.map(a => (
            <StoryCard
              key={a.id}
              article={a}
              stageId={stage.id}
              onMoveForward={onMoveForward}
              onApprove={onApprove}
              onReject={onReject}
              onEditorialReview={onEditorialReview}
            />
          ))
        )}
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AdminStoryPipeline() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')

  const { data, isLoading, isFetched } = useQuery({
    queryKey: ['admin-articles'],
    queryFn: () => articlesApi.listAll(),
    refetchInterval: 20000,
  })

  const [pipelineError, setPipelineError] = useState('')
  const handlePipelineError = (label) => (err) => {
    const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '操作失敗'
    setPipelineError(`${label}：${msg}`)
    setTimeout(() => setPipelineError(''), 6000)
  }

  const approveArticle = useMutation({
    mutationFn: (article) => article.review_status === 'approved'
      ? articlesApi.publish(article.id)
      : articlesApi.approve(article.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handlePipelineError('核准/發布'),
  })

  const moveForward = useMutation({
    mutationFn: ({ article, action, patch }) => {
      if (action === 'write') return articlesApi.writeDraft(article.id)
      if (action === 'fact-check') return articlesApi.factCheck(article.id)
      return articlesApi.update(article.id, patch)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handlePipelineError('推進流程'),
  })

  const rejectArticle = useMutation({
    mutationFn: (id) => articlesApi.reject(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handlePipelineError('退回修改'),
  })

  const editorialReview = useMutation({
    mutationFn: (id) => articlesApi.editorialReview(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handlePipelineError('品質審查'),
  })

  const sourceArticles = data?.items || []
  const allArticles = sourceArticles.filter(a => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (a.title || '').toLowerCase().includes(q) ||
      (a.summary || '').toLowerCase().includes(q)
    )
  })

  // Assign each article to a stage
  const stageMap = {}
  STAGES.forEach(s => { stageMap[s.id] = [] })
  allArticles.forEach(a => {
    const sid = assignStage(a)
    stageMap[sid].push(a)
  })

  function handleMoveForward(article, fromStageId) {
    if (fromStageId === 'scout') {
      moveForward.mutate({ article, action: 'update', patch: { status: 'draft', importance_score: 6 } })
      return
    }
    if (fromStageId === 'writing') {
      moveForward.mutate({ article, action: 'write' })
      return
    }
    if (fromStageId === 'review') {
      moveForward.mutate({ article, action: 'fact-check' })
    }
  }

  const totalArticles = allArticles.length
  const publishedCount = stageMap['published']?.length ?? 0
  const pendingCount = stageMap['pending']?.length ?? 0
  const writingCount = stageMap['writing']?.length ?? 0
  const reviewCount = stageMap['review']?.length ?? 0

  if (!isFetched) {
    return (
      <AdminLayout>
        <AdminPageSkeleton statCount={4} sectionCount={1} />
      </AdminLayout>
    )
  }

  return (
    <AdminLayout pendingCount={pendingCount}>
      <AdminErrorBanner message={pipelineError} />
      <div className="p-6">
        <AdminPageHeader
          title="選題流水線"
          description={`${totalArticles} 篇文章正在跑流程，其中 ${publishedCount} 篇已上線，${pendingCount} 篇正等總編決策。`}
          actions={(
            <>
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="搜尋文章…"
                  className="w-[180px] rounded-lg border border-gray-200 py-2 pl-8 pr-3 text-[12px] focus:outline-none focus:ring-2 focus:ring-[#E85D04]/20"
                />
              </div>
              <button
                onClick={() => qc.invalidateQueries({ queryKey: ['admin-articles'] })}
                className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[12px] text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              >
                <RefreshCw size={12} />
                更新
              </button>
            </>
          )}
        />

        <AdminPageGuide storageKey="pipeline" title="流水線讓你一眼掌握每篇稿件的進度">
          每篇文章從入庫到發布都會經過四個階段，在這裡用看板方式呈現：<strong>情報員偵測</strong>（剛抓到的訊號）→ <strong>撰稿中</strong>（AI 正在寫稿）→ <strong>待總編決策</strong>（已完成核查，等你核准）→ <strong>已上線</strong>（公開發布）。
          <br /><br />
          這一頁以「查看進度」為主，不用每天都來。真正需要你操作的核准動作，建議到左側「收件匣」完成，更快更集中。右上角搜尋框可以快速找到特定文章。
        </AdminPageGuide>

        <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            icon={Layers}
            label="總卡片"
            value={totalArticles}
            hint="用同一個看板追蹤從訊號到發布的進度。"
            accent="slate"
          />
          <AdminStatCard
            icon={PenLine}
            label="待進稿"
            value={writingCount}
            hint="這批題目值得催動寫稿 Agent 進版。"
            accent="amber"
          />
          <AdminStatCard
            icon={ShieldCheck}
            label="待核查"
            value={reviewCount}
            hint="這批已進入成稿階段，建議優先補足核查。"
            accent="blue"
          />
          <AdminStatCard
            icon={Sparkles}
            label="待總編決策"
            value={pendingCount}
            hint="可直接從此頁推進或前往收件匣集中處理。"
            accent="orange"
          />
        </div>

        {/* Pipeline flow indicator */}
        <div className="flex items-center gap-1 mb-5 overflow-x-auto pb-1">
          {STAGES.map((s, i) => {
            const Icon = s.icon
            return (
              <React.Fragment key={s.id}>
                <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-full px-3 py-1.5 flex-shrink-0">
                  <Icon size={11} style={{ color: s.color }} />
                  <span className="text-[11px] font-semibold text-gray-700">{s.label}</span>
                  <span className="text-[10px] text-gray-400">({stageMap[s.id]?.length ?? 0})</span>
                </div>
                {i < STAGES.length - 1 && (
                  <ChevronRight size={14} className="text-gray-300 flex-shrink-0" />
                )}
              </React.Fragment>
            )
          })}
        </div>

        {/* Kanban board */}
        {isLoading ? (
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="animate-pulse rounded-2xl border border-gray-200 bg-white p-4">
                <div className="mb-3 h-4 w-24 rounded bg-slate-200" />
                <div className="mb-2 h-3 w-full rounded bg-slate-100" />
                <div className="h-20 rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        ) : sourceArticles.length === 0 ? (
          <AdminEmptyState
            icon={Layers}
            title="目前還沒有任何文章卡片"
            description="先到 AI 編輯室觸發情報員抓取新來源，或在選題局設定焦點後再回來追蹤整條流程。"
          />
        ) : totalArticles === 0 ? (
          <AdminEmptyState
            icon={Search}
            title="找不到符合搜尋條件的文章"
            description="試著清空搜尋字詞，或改到文章庫用更完整的篩選條件查找。"
            compact
          />
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-4">
            {STAGES.map(stage => (
              <KanbanColumn
                key={stage.id}
                stage={stage}
                articles={stageMap[stage.id] || []}
                onMoveForward={handleMoveForward}
                onApprove={(id) => {
                  const article = allArticles.find(a => a.id === id)
                  if (article) approveArticle.mutate(article)
                }}
                onReject={(id) => rejectArticle.mutate(id)}
                onEditorialReview={(id) => editorialReview.mutateAsync(id)}
              />
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
