'use client'

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import AdminLayout from '@/components/admin/AdminLayout'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'
import { isArticlePublished } from '@/utils/articleStatus'
import {
  AdminPageHeader,
  AdminPageGuide,
  AdminStatCard,
  AdminEmptyState,
  AdminErrorBanner,
  AdminSection,
  AdminLinkButton,
} from '@/components/admin/AdminUI'
import { articles as articlesApi, articles, newsletters as nlApi, admin } from '@/api/client'
import { formatNewsletterError } from '@/utils/newsletterErrors'
import ArticleReviewModal from '@/components/admin/ArticleReviewModal'
import {
  CheckCircle, XCircle, Edit3, FileText, BookOpen,
  Mail, RefreshCw, Send, Target, Sparkles, ChevronRight, CalendarClock, Newspaper, Bot,
  ShieldCheck, ShieldAlert, AlertTriangle,
  Star,
} from 'lucide-react'

// ── helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso) {
  if (!iso) return '—'
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return '剛剛'
  if (m < 60) return `${m} 分鐘前`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} 小時前`
  return `${Math.floor(h / 24)} 天前`
}

function isWithinDays(iso, days) {
  if (!iso) return false
  const diff = Date.now() - new Date(iso).getTime()
  return diff >= 0 && diff <= days * 24 * 60 * 60 * 1000
}

function ImportanceBar({ score = 5 }) {
  const filled = Math.round((score / 10) * 5)
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className={`w-1.5 h-3 rounded-sm ${i < filled ? 'bg-[#E85D04]' : 'bg-gray-200'}`}
        />
      ))}
    </div>
  )
}


// ── Article decision card ─────────────────────────────────────────────────────

function ArticleCard({ article, onApprove, onReject, onEdit }) {
  const [showReview, setShowReview] = useState(false)
  const topicsArr = Array.isArray(article.topics)
    ? article.topics
    : typeof article.topics === 'string'
      ? article.topics.split(',').map(t => t.trim()).filter(Boolean)
      : []

  const factCheck = article.fact_check_result || null
  const hasIssues = factCheck && (factCheck.flags?.length > 0 || factCheck.verdict === 'fail' || factCheck.verdict === 'warning')

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
        <div className="p-4">
          <div className="flex items-start gap-3">
            {/* Left: importance indicator */}
            <div className="flex flex-col items-center gap-1 pt-0.5">
              <ImportanceBar score={article.importance_score} />
              <span className="text-[10px] text-gray-400">{article.importance_score}/10</span>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start gap-2 mb-1">
                <span className="inline-block text-[10px] font-bold tracking-wide uppercase px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded">
                  待核准
                </span>
                {hasIssues && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded">
                    <AlertTriangle size={9} /> 核查旗標
                  </span>
                )}
                <span className="text-[11px] text-gray-400 mt-0.5 ml-auto">{timeAgo(article.created_at)}</span>
              </div>
              <h3 className="font-bold text-[14px] leading-snug text-gray-900 mb-1.5">
                {article.title}
              </h3>
              {topicsArr.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {topicsArr.slice(0, 4).map(t => (
                    <span key={t} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">
                      {t}
                    </span>
                  ))}
                </div>
              )}
              {article.summary && (
                <p className="text-[12.5px] text-gray-600 leading-relaxed line-clamp-2">
                  {article.summary}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Action bar */}
        <div className="border-t border-gray-100 flex divide-x divide-gray-100">
          <button
            onClick={() => setShowReview(true)}
            className="flex-[2] flex items-center justify-center gap-1.5 py-2.5 text-[12px] font-semibold text-[#E85D04] hover:bg-orange-50 transition-colors"
          >
            <BookOpen size={13} />
            閱讀撰稿 · 做決定
          </button>
          <button
            onClick={() => onEdit(article)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[12px] font-semibold text-gray-500 hover:bg-gray-50 transition-colors"
          >
            <Edit3 size={13} />
            快速編輯
          </button>
        </div>
      </div>

      {showReview && (
        <ArticleReviewModal
          article={article}
          onApprove={onApprove}
          onReject={onReject}
          onClose={() => setShowReview(false)}
        />
      )}
    </>
  )
}

// ── Newsletter decision card ───────────────────────────────────────────────────

function NewsletterCard({ nl, onSend, onEdit }) {
  const lines = (nl.content || '').split('\n').filter(Boolean)
  const subject = nl.subject || lines[0] || '（無主旨）'

  return (
    <div className="bg-white border border-amber-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center flex-shrink-0">
            <Mail size={15} className="text-amber-600" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold tracking-wide uppercase px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded">
                電子報草稿
              </span>
              <span className="text-[11px] text-gray-400">{timeAgo(nl.created_at)}</span>
            </div>
            <h3 className="font-bold text-[14px] leading-snug text-gray-900 mb-1">
              {subject}
            </h3>
            <p className="text-[12px] text-gray-500">
              共 {lines.length} 段內容 · 約 {nl.content?.length || 0} 字
            </p>
          </div>
        </div>
      </div>
      <div className="border-t border-amber-100 flex divide-x divide-amber-100">
        <button
          onClick={() => onSend(nl.id)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[12px] font-semibold text-amber-600 hover:bg-amber-50 transition-colors"
        >
          <Send size={13} />
          核准發送
        </button>
        <button
          onClick={() => onEdit(nl)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[12px] font-semibold text-gray-500 hover:bg-gray-50 transition-colors"
        >
          <Edit3 size={13} />
          修改
        </button>
      </div>
    </div>
  )
}

// ── Edit modal ────────────────────────────────────────────────────────────────

function EditModal({ item, type, onClose, onSave }) {
  const [title, setTitle] = useState(item?.title || item?.subject || '')
  const [summary, setSummary] = useState(item?.summary || item?.content || '')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    try {
      await onSave({ title, summary })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b">
          <h2 className="font-bold text-[15px]">{type === 'article' ? '編輯文章' : '編輯電子報'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
              {type === 'article' ? '標題' : '主旨'}
            </label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#E85D04]/30"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
              {type === 'article' ? '摘要' : '內容'}
            </label>
            <textarea
              value={summary}
              onChange={e => setSummary(e.target.value)}
              rows={8}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#E85D04]/30 resize-none"
            />
          </div>
        </div>
        <div className="p-5 border-t flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-[13px] text-gray-600 hover:bg-gray-100 rounded-lg">取消</button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-[13px] bg-[#E85D04] text-white font-semibold rounded-lg hover:bg-[#d44f00] disabled:opacity-50"
          >
            {saving ? '儲存中…' : '儲存'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AdminInbox() {
  const qc = useQueryClient()
  const [editTarget, setEditTarget] = useState(null)
  const [tab, setTab] = useState('all') // 'all' | 'articles' | 'newsletters'
  const [inboxError, setInboxError] = useState(null)
  const handleInboxError = (label) => (err) => {
    const msg = label.includes('電子報')
      ? formatNewsletterError(err)
      : (err?.response?.data?.message || err?.response?.data?.error || err?.message || '操作失敗')
    setInboxError(`${label}：${msg}`)
    setTimeout(() => setInboxError(null), 6000)
  }

  const { data: artData, isLoading: artLoading, isFetched: artFetched } = useQuery({
    queryKey: ['inbox-articles'],
    queryFn: () => articlesApi.listAll(),
    refetchInterval: 30000,
  })

  const { data: nlData, isLoading: nlLoading, isFetched: nlFetched } = useQuery({
    queryKey: ['newsletters'],
    queryFn: () => nlApi.list(),
    refetchInterval: 30000,
  })

  const { data: dashData } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => admin.dashboard(),
  })

  const { data: agendaData } = useQuery({
    queryKey: ['admin-agenda'],
    queryFn: () => admin.getAgenda(),
  })

  const allArticles = artData?.items || []
  const allNewsletters = nlData?.items || []

  // Articles awaiting editorial approval
  const pendingArticles = allArticles.filter(a => a.review_status === 'pending_review')

  // Newsletter drafts not yet sent
  const pendingNewsletters = allNewsletters.filter(n => !n.sent_at)

  const totalPending = pendingArticles.length + pendingNewsletters.length
  const todayPending = pendingArticles.filter((a) => isWithinDays(a.created_at || a.updated_at, 1)).length
    + pendingNewsletters.filter((n) => isWithinDays(n.created_at || n.updated_at, 1)).length
  const weekPending = pendingArticles.filter((a) => isWithinDays(a.created_at || a.updated_at, 7)).length
    + pendingNewsletters.filter((n) => isWithinDays(n.created_at || n.updated_at, 7)).length
  const weekPublished = allArticles.filter((a) => isArticlePublished(a) && isWithinDays(a.published_at || a.updated_at || a.created_at, 7)).length
  const weekSentNewsletters = allNewsletters.filter((n) => n.sent_at && isWithinDays(n.sent_at, 7)).length

  const approveArticle = useMutation({
    mutationFn: (id) => articlesApi.approve(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inbox-articles'] })
      qc.invalidateQueries({ queryKey: ['admin-articles'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: handleInboxError('核准文章'),
  })

  const rejectArticle = useMutation({
    mutationFn: (id) => articlesApi.reject(id, { reason: '收件匣操作拒絕' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inbox-articles'] })
      qc.invalidateQueries({ queryKey: ['admin-articles'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: handleInboxError('退回文章'),
  })

  const sendNewsletter = useMutation({
    mutationFn: (id) => nlApi.send(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['newsletters'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: handleInboxError('發送電子報'),
  })

  const saveArticle = useMutation({
    mutationFn: ({ id, data }) => articlesApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inbox-articles'] })
      qc.invalidateQueries({ queryKey: ['admin-articles'] })
    },
    onError: handleInboxError('儲存文章'),
  })

  const saveNewsletter = useMutation({
    mutationFn: ({ id, data }) => nlApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['newsletters'] }),
    onError: handleInboxError('儲存電子報'),
  })

  function handleSaveEdit(payload) {
    if (editTarget.type === 'article') {
      return saveArticle.mutateAsync({
        id: editTarget.item.id,
        data: { title: payload.title, summary: payload.summary }
      })
    } else {
      return saveNewsletter.mutateAsync({
        id: editTarget.item.id,
        data: { subject: payload.title, content: payload.summary }
      })
    }
  }

  const isLoading = artLoading || nlLoading
  const isBooting = !artFetched || !nlFetched

  if (isBooting) {
    return (
      <AdminLayout>
        <AdminPageSkeleton statCount={4} sectionCount={2} />
      </AdminLayout>
    )
  }

  // Filtered items for current tab
  const showArticles = tab === 'all' || tab === 'articles'
  const showNewsletters = tab === 'all' || tab === 'newsletters'

  return (
    <AdminLayout pendingCount={totalPending}>
      <AdminErrorBanner message={inboxError} />
      <div className="p-6 max-w-[920px] mx-auto">

        <AdminPageHeader
          title="收件匣"
          description={new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
          storageKey="inbox"
          actions={(
            <button
              onClick={() => {
                qc.invalidateQueries({ queryKey: ['inbox-articles'] })
                qc.invalidateQueries({ queryKey: ['newsletters'] })
                qc.invalidateQueries({ queryKey: ['dashboard'] })
              }}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[12px] text-gray-500 hover:bg-gray-50 hover:text-gray-700"
            >
              <RefreshCw size={12} />
              更新
            </button>
          )}
        />

        <AdminPageGuide storageKey="inbox" title="收件匣是你每天的工作起點">
          所有需要你做決定的事項都會自動匯集到這裡：已完成 AI 撰稿與事實核查、等待你核准的文章，以及 AI 生成完畢、等待你確認發送的電子報草稿。
          <br /><br />
          <strong>文章審核流程：</strong>點「閱讀撰稿 · 做決定」開啟審稿彈窗，可看到完整中文草稿、事實核查結果，以及 DeepSeek AI 的編輯品質評分（可讀性、邏輯、台灣角度、用語自然度）。確認無誤後按「核准發布」；有疑慮可先送交 DeepSeek 品質審查再決定，或直接「退回修改」讓 AI 重寫。
          <br /><br />
          <strong>電子報流程：</strong>在下方「電子報」標籤確認草稿後送出。整個工作台不需要跳到其他頁面。
        </AdminPageGuide>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 mb-6">
          {[
            {
              icon: CalendarClock,
              label: '今日新增待處理',
              value: todayPending,
              hint: todayPending > 0 ? '今天有新任務進來，優先確認是否要進版。' : '今天尚未新增待處理項目。',
              accent: 'blue',
            },
            {
              icon: FileText,
              label: '本週待處理',
              value: weekPending,
              hint: `文章 ${pendingArticles.length} 篇，電子報 ${pendingNewsletters.length} 份仍待你決策。`,
              accent: 'amber',
            },
            {
              icon: Newspaper,
              label: '本週已發布',
              value: weekPublished,
              hint: weekPublished > 0 ? '可回頭檢查是否已補上對應後續追蹤與議題延伸。' : '本週還沒有完成發布的文章。',
              accent: 'emerald',
            },
            {
              icon: Send,
              label: '本週已送出',
              value: weekSentNewsletters,
              hint: weekSentNewsletters > 0 ? '可去數據室追蹤開信與點擊表現。' : '尚未送出電子報，先確認草稿與選題是否到位。',
              accent: 'violet',
            },
          ].map((stat) => (
            <AdminStatCard
              key={stat.label}
              icon={stat.icon}
              label={stat.label}
              value={stat.value}
              hint={stat.hint}
              accent={stat.accent}
            />
          ))}
        </div>

        {/* ── Editorial Agenda banner ── */}
        {agendaData && (
          <AdminSection
            icon={Target}
            title="本期選題焦點"
            description={agendaData.focus_topics?.length > 0
              ? `${agendaData.issue_label} 已設定，接下來的電子報與選材會優先參考這組主題。`
              : '尚未設定本期焦點，電子報記者會回退使用既有白名單主題。'}
            className={`mb-5 ${agendaData.focus_topics?.length > 0 ? 'border-orange-200 bg-orange-50/40' : 'bg-white'}`}
            action={(
              <Link
                href="/admin/agenda"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E85D04] hover:underline"
              >
                {agendaData.focus_topics?.length > 0 ? '修改焦點' : '設定本期焦點'}
                <ChevronRight size={12} />
              </Link>
            )}
          >
            {agendaData.focus_topics?.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {agendaData.focus_topics.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full bg-[#E85D04] px-2 py-0.5 text-[11px] font-semibold text-white">
                    <Sparkles size={9} />
                    {t}
                  </span>
                ))}
              </div>
            ) : null}
            {agendaData.editorial_angle && (
              <p className="mt-2 text-[11.5px] italic text-gray-600">"{agendaData.editorial_angle}"</p>
            )}
          </AdminSection>
        )}

        {/* ── Tab bar ── */}
        <div className="flex gap-1 mb-5 bg-gray-100 p-1 rounded-lg w-fit">
          {[
            { id: 'all', label: `全部 ${totalPending}` },
            { id: 'articles', label: `文章 ${pendingArticles.length}` },
            { id: 'newsletters', label: `電子報 ${pendingNewsletters.length}` },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-1.5 rounded-md text-[12px] font-semibold transition-all ${
                tab === t.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Content ── */}
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div key={idx} className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5">
                <div className="mb-3 h-4 w-40 rounded bg-slate-200" />
                <div className="mb-2 h-4 w-2/3 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : totalPending === 0 ? (
          <AdminEmptyState
            icon={CheckCircle}
            title="目前沒有待你決策的項目"
            description="收件匣已清空。你可以去選題局確認本期方向、到流水線查看稿件推進狀態，或到 AI 編輯室手動催動 Agent。"
            primaryAction={<AdminLinkButton href="/admin/agenda" tone="soft">前往選題局</AdminLinkButton>}
            secondaryAction={<AdminLinkButton href="/admin/agents">查看 AI 編輯室</AdminLinkButton>}
          />
        ) : (
          <div className="space-y-4">

            {/* Articles section */}
            {showArticles && pendingArticles.length > 0 && (
              <AdminSection
                icon={FileText}
                title={`文章核准 · ${pendingArticles.length} 篇`}
                description="這些稿件已完成成稿與事實核查，正在等總編做最後決策。"
                action={<AdminLinkButton href="/admin/articles">前往文章庫</AdminLinkButton>}
              >
                <div className="space-y-3">
                  {pendingArticles.map(article => (
                    <ArticleCard
                      key={article.id}
                      article={article}
                      onApprove={(id) => approveArticle.mutate(id)}
                      onReject={(id) => rejectArticle.mutate(id)}
                      onEdit={(a) => setEditTarget({ item: a, type: 'article' })}
                    />
                  ))}
                </div>
              </AdminSection>
            )}

            {/* Newsletter section */}
            {showNewsletters && pendingNewsletters.length > 0 && (
              <AdminSection
                icon={Mail}
                title={`電子報發送 · ${pendingNewsletters.length} 份`}
                description="發送前請至少確認主旨、內容段落與本期焦點是否一致。"
                action={<AdminLinkButton href="/admin/newsletter-desk">前往電子報台</AdminLinkButton>}
              >
                <div className="space-y-3">
                  {pendingNewsletters.map(nl => (
                    <NewsletterCard
                      key={nl.id}
                      nl={nl}
                      onSend={(id) => sendNewsletter.mutate(id)}
                      onEdit={(n) => setEditTarget({ item: n, type: 'newsletter' })}
                    />
                  ))}
                </div>
              </AdminSection>
            )}

            {tab === 'articles' && pendingArticles.length === 0 && (
              <AdminEmptyState
                icon={FileText}
                title="目前沒有待核准文章"
                description="可以去流水線看哪些稿件還卡在成稿或核查階段。"
                compact
                primaryAction={<AdminLinkButton href="/admin/pipeline" tone="soft">前往流水線</AdminLinkButton>}
              />
            )}

            {tab === 'newsletters' && pendingNewsletters.length === 0 && (
              <AdminEmptyState
                icon={Mail}
                title="目前沒有待發電子報"
                description="若要催出新一期內容，可直接前往電子報台讓 AI 先起草。"
                compact
                primaryAction={<AdminLinkButton href="/admin/newsletter-desk" tone="soft">前往電子報台</AdminLinkButton>}
              />
            )}

          </div>
        )}

        {/* ── System insight ── */}
        {dashData && (
          <AdminSection
            icon={Bot}
            title="本週運行概況"
            description="這組數字保留全站累積與本週決策視角，讓你快速判斷今天要往哪個區塊追。"
            className="mt-8"
          >
            <div className="grid grid-cols-3 gap-4 text-center">
              {[
                { label: '累計提案', value: dashData.proposals_count ?? 0 },
                { label: '電子報總計', value: dashData.newsletters_count ?? 0 },
                { label: '發送記錄', value: dashData.delivery_count ?? 0 },
              ].map(s => (
                <div key={s.label}>
                  <div className="text-[20px] font-black text-gray-800">{s.value}</div>
                  <div className="text-[11px] text-gray-400">{s.label}</div>
                </div>
              ))}
            </div>
          </AdminSection>
        )}
      </div>

      {/* ── Edit modal ── */}
      {editTarget && (
        <EditModal
          item={editTarget.item}
          type={editTarget.type}
          onClose={() => setEditTarget(null)}
          onSave={handleSaveEdit}
        />
      )}
    </AdminLayout>
  )
}
