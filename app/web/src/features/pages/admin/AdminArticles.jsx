'use client'

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { admin, articles as articlesApi } from '@/api/client'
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
import { getContentTypeLabel, getContentTypeOptions } from '@/utils/contentTypes'
import { REGION_LABELS } from '@/utils/topicColors'
import {
  Pencil, Trash2, X, ExternalLink, Search, Filter, Globe,
  ShieldCheck, ShieldAlert, ShieldX, CheckCircle, XCircle,
  AlertTriangle, Play, Eye, Loader2, PenLine
} from 'lucide-react'
function toTopicsArray(topics) {
  if (!topics) return []
  if (Array.isArray(topics)) return topics
  return topics.split(/[、,，\s]+/).map(t => t.trim()).filter(Boolean)
}

function hasEditorialDraft(article) {
  return Boolean(
    article?.subtitle ||
    article?.deck ||
    (Array.isArray(article?.key_points) && article.key_points.length > 0) ||
    /^##\s+/m.test(article?.full_text || '')
  )
}

const TOPIC_COLORS = {
  'AI 策略與治理': 'bg-purple-100 text-purple-700',
  '企業 AI 導入': 'bg-blue-100 text-blue-700',
  'AI 技術突破': 'bg-cyan-100 text-cyan-700',
  'AI 應用場景': 'bg-green-100 text-green-700',
  'AI 人才與組織': 'bg-amber-100 text-amber-700',
  'AI 投資與市場': 'bg-orange-100 text-orange-700',
}

const REVIEW_STATUS = {
  draft:          { label: '草稿',   cls: 'bg-gray-100 text-gray-600' },
  pending_review: { label: '待審核', cls: 'bg-amber-100 text-amber-700' },
  approved:       { label: '已核准', cls: 'bg-emerald-100 text-emerald-700' },
  published:      { label: '已發布', cls: 'bg-green-100 text-green-800' },
  rejected:       { label: '已退回', cls: 'bg-red-100 text-red-700' },
}

const FC_STATUS = {
  pass:    { label: '通過', Icon: ShieldCheck, cls: 'text-green-600' },
  warning: { label: '有疑慮', Icon: ShieldAlert, cls: 'text-amber-600' },
  fail:    { label: '未通過', Icon: ShieldX, cls: 'text-red-600' },
}

function TopicBadge({ topic }) {
  const cls = TOPIC_COLORS[topic] || 'bg-gray-100 text-gray-600'
  return <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${cls}`}>{topic}</span>
}

function ScoreDot({ score }) {
  const color = score >= 8 ? 'text-red-500' : score >= 6 ? 'text-orange-500' : 'text-gray-400'
  return <span className={`font-black text-sm ${color}`}>{score ?? '—'}</span>
}

function ReviewBadge({ status }) {
  const cfg = REVIEW_STATUS[status] || REVIEW_STATUS.draft
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.cls}`}>
      {cfg.label}
    </span>
  )
}

function FactCheckBadge({ result }) {
  if (!result) return <span className="text-[10px] text-gray-400">未核查</span>
  const cfg = FC_STATUS[result.status] || FC_STATUS.fail
  const FcIcon = cfg.Icon
  return (
    <span className={`flex items-center gap-1 text-[10px] font-bold ${cfg.cls}`}>
      <FcIcon size={12} />
      {cfg.label}
    </span>
  )
}

function FactCheckDetail({ result }) {
  if (!result) return null
  return (
    <div className="mt-3 p-4 bg-gray-50 rounded-lg border border-gray-200 text-xs space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="text-center p-2 bg-white rounded border">
          <div className="text-gray-500 mb-1">來源可存取</div>
          <div className={result.checks?.source_accessible ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
            {result.checks?.source_accessible ? '是' : '否'}
          </div>
        </div>
        <div className="text-center p-2 bg-white rounded border">
          <div className="text-gray-500 mb-1">數字驗證</div>
          <div className={result.checks?.numbers_verified ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
            {result.checks?.numbers_verified ? '通過' : '有問題'}
          </div>
        </div>
        <div className="text-center p-2 bg-white rounded border">
          <div className="text-gray-500 mb-1">引用驗證</div>
          <div className={result.checks?.quotes_verified ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
            {result.checks?.quotes_verified ? '通過' : '有問題'}
          </div>
        </div>
        <div className="text-center p-2 bg-white rounded border">
          <div className="text-gray-500 mb-1">原文保留</div>
          <div className={result.checks?.has_original_content ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
            {result.checks?.has_original_content ? '是' : '否'}
          </div>
        </div>
      </div>
      {Array.isArray(result.issues) && result.issues.length > 0 && (
        <div className="space-y-1.5">
          <div className="font-bold text-gray-700">問題列表 ({result.issues.length})</div>
          {result.issues.map((issue, idx) => (
            <div key={idx} className={`flex items-start gap-2 p-2 rounded ${
              issue.severity === 'error' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
            }`}>
              {issue.severity === 'error'
                ? <XCircle size={12} className="mt-0.5 flex-shrink-0" />
                : <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />}
              <span>{issue.detail}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function EditModal({ article, onClose, onSave }) {
  const topicsArr = toTopicsArray(article.topics)
  const [form, setForm] = useState({
    title: article.title || '',
    summary: article.summary || '',
    importance_score: article.importance_score || 5,
    topics: topicsArr.join('、'),
  })
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="font-black text-gray-900">編輯文章</h3>
          <button onClick={onClose}><X size={18} className="text-gray-400 hover:text-gray-700" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">標題</label>
            <input
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">摘要</label>
            <textarea
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm h-24 resize-none"
              value={form.summary}
              onChange={e => setForm(f => ({ ...f, summary: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">重要性 (1-10)</label>
              <input
                type="number" min={1} max={10}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                value={form.importance_score}
                onChange={e => setForm(f => ({ ...f, importance_score: parseInt(e.target.value) || 5 }))}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">主題（用、分隔）</label>
              <input
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                value={form.topics}
                onChange={e => setForm(f => ({ ...f, topics: e.target.value }))}
              />
            </div>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">取消</button>
          <button
            onClick={() => onSave({
              ...form,
              topics: form.topics.split(/[、,，]/).map(t => t.trim()).filter(Boolean)
            })}
            className="px-4 py-2 text-sm bg-[#E85D04] text-white rounded-lg font-semibold hover:bg-[#d44f00]"
          >
            儲存
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AdminArticles() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [topicFilter, setTopicFilter] = useState('')
  const [regionFilter, setRegionFilter] = useState('')
  const [contentTypeFilter, setContentTypeFilter] = useState('')
  const [reviewFilter, setReviewFilter] = useState('')
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [expandedFc, setExpandedFc] = useState(null)
  const [checkingId, setCheckingId] = useState(null)
  const [writingId, setWritingId] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [bulkAction, setBulkAction] = useState(null)

  const { data, isLoading, isFetched } = useQuery({
    queryKey: ['admin-articles'],
    queryFn: () => articlesApi.listAll(),
  })

  const { data: settingsData, isFetched: settingsFetched } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => admin.getSettings(),
  })

  const [mutError, setMutError] = useState(null)
  const handleMutError = (label) => (err) => {
    const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '操作失敗'
    setMutError(`${label}：${msg}`)
    setTimeout(() => setMutError(null), 6000)
  }

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => articlesApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handleMutError('儲存'),
  })

  const deleteMut = useMutation({
    mutationFn: (id) => articlesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-articles'] })
      setConfirmDelete(null)
    },
    onError: handleMutError('刪除'),
  })

  const factCheckMut = useMutation({
    mutationFn: (id) => articlesApi.factCheck(id),
    onMutate: (id) => setCheckingId(id),
    onSettled: () => setCheckingId(null),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handleMutError('事實核查'),
  })

  const writeDraftMut = useMutation({
    mutationFn: (id) => articlesApi.writeDraft(id),
    onMutate: (id) => setWritingId(id),
    onSettled: () => setWritingId(null),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handleMutError('撰稿'),
  })

  const approveMut = useMutation({
    mutationFn: (id) => articlesApi.approve(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handleMutError('核准'),
  })

  const rejectMut = useMutation({
    mutationFn: (id) => articlesApi.reject(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handleMutError('拒絕'),
  })

  const publishMut = useMutation({
    mutationFn: (id) => articlesApi.publish(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-articles'] }),
    onError: handleMutError('發布'),
  })

  const items = (data?.items ?? []).filter(a => {
    const q = search.toLowerCase()
    const topicsArr = toTopicsArray(a.topics)
    const matchSearch = !q || a.title?.toLowerCase().includes(q) || a.summary?.toLowerCase().includes(q)
    const matchTopic = !topicFilter || topicsArr.includes(topicFilter)
    const matchRegion = !regionFilter || a.source_region === regionFilter
    const matchContentType = !contentTypeFilter || a.content_type === contentTypeFilter
    const matchReview = !reviewFilter || a.review_status === reviewFilter
    return matchSearch && matchTopic && matchRegion && matchContentType && matchReview
  })

  const allTopics = [...new Set((data?.items ?? []).flatMap(a => toTopicsArray(a.topics)))]
  const contentTypeOptions = getContentTypeOptions(settingsData)

  const counts = {
    total: data?.items?.length ?? 0,
    draft: (data?.items ?? []).filter(a => a.review_status === 'draft').length,
    pending: (data?.items ?? []).filter(a => a.review_status === 'pending_review').length,
    approved: (data?.items ?? []).filter(a => a.review_status === 'approved' || a.review_status === 'published').length,
  }
  const selectedItems = items.filter((item) => selectedIds.includes(item.id))
  const selectedEligible = {
    factCheck: selectedItems.filter((article) => article.review_status !== 'published'),
    approve: selectedItems.filter((article) => article.fact_check_result?.status === 'pass' && !['approved', 'published'].includes(article.review_status)),
    publish: selectedItems.filter((article) => article.review_status === 'approved'),
    reject: selectedItems.filter((article) => !['rejected', 'draft', 'published'].includes(article.review_status)),
  }

  async function runBulkAction(label, articles, handler) {
    if (articles.length === 0) return
    setBulkAction(label)
    const results = await Promise.allSettled(articles.map((article) => handler(article.id)))
    const failedCount = results.filter((result) => result.status === 'rejected').length
    qc.invalidateQueries({ queryKey: ['admin-articles'] })
    setSelectedIds([])
    setBulkAction(null)
    if (failedCount > 0) {
      setMutError(`${label}：${articles.length - failedCount} 筆成功，${failedCount} 筆失敗`)
      setTimeout(() => setMutError(null), 6000)
    }
  }

  if (!isFetched || !settingsFetched) {
    return (
      <AdminLayout>
        <AdminPageSkeleton statCount={4} sectionCount={2} />
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <AdminErrorBanner message={mutError} />

      {editing && (
        <EditModal
          article={editing}
          onClose={() => setEditing(null)}
          onSave={(updated) => {
            updateMut.mutate({ id: editing.id, data: updated })
            setEditing(null)
          }}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full text-center">
            <p className="font-black text-gray-900 mb-2">確定要刪除？</p>
            <p className="text-sm text-gray-500 mb-6 line-clamp-2">{confirmDelete.title}</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 text-sm border border-gray-200 rounded-lg">取消</button>
              <button
                onClick={() => deleteMut.mutate(confirmDelete.id)}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg font-semibold"
              >
                刪除
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-6 max-w-[1180px] mx-auto">
        <AdminPageHeader
          title="文章庫"
          description={`共 ${counts.total} 篇文章。這一頁以高密度審核為主，支援主題與狀態篩選、批次核查、批次核准與批次發布。`}
        />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 mb-6">
          <AdminStatCard icon={PenLine} label="草稿" value={counts.draft} hint="尚未完成核查或總編審核。" accent="slate" />
          <AdminStatCard icon={ShieldCheck} label="待審" value={counts.pending} hint="已進入總編審核階段的文章數。" accent="amber" />
          <AdminStatCard icon={CheckCircle} label="可發布" value={(data?.items ?? []).filter((article) => article.review_status === 'approved').length} hint="這批已核准，可直接發布。" accent="emerald" />
          <AdminStatCard icon={Globe} label="已發布" value={(data?.items ?? []).filter((article) => isArticlePublished(article)).length} hint="可回數據室看表現。" accent="blue" />
        </div>

        <AdminPageGuide storageKey="articles" title="文章庫：所有稿件的完整清單與批次操作">
          這裡列出系統中每一篇文章，可以搜尋、篩選狀態，也可以勾選多篇進行<strong>批次核准、批次發布或批次退回</strong>，適合一次處理大量稿件。
          <br /><br />
          <strong>審核流程（從左到右）：</strong>草稿（剛入庫）→ 事實核查（AI 自動核查數字與引用）→ 待審核（你來看）→ 核准→ 發布上線。若只要處理一兩篇，建議直接到左側「收件匣」操作更快。文章右側操作欄可點「查看」看全文，點「編輯」直接修改。
        </AdminPageGuide>

        {/* Filters */}
        <div className="flex gap-3 mb-5 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
              placeholder="搜尋標題或摘要…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
            value={reviewFilter}
            onChange={e => setReviewFilter(e.target.value)}
          >
            <option value="">所有狀態</option>
            {Object.entries(REVIEW_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <select
              className="pl-8 pr-8 py-2 border border-gray-200 rounded-lg text-sm bg-white appearance-none"
              value={topicFilter}
              onChange={e => setTopicFilter(e.target.value)}
            >
              <option value="">所有主題</option>
              {allTopics.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="relative">
            <Globe size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <select
              className="pl-8 pr-8 py-2 border border-gray-200 rounded-lg text-sm bg-white appearance-none"
              value={regionFilter}
              onChange={e => setRegionFilter(e.target.value)}
            >
              <option value="">所有區域</option>
              {Object.entries(REGION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <select
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
            value={contentTypeFilter}
            onChange={e => setContentTypeFilter(e.target.value)}
          >
            <option value="">所有類型</option>
            {contentTypeOptions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </div>

        {selectedItems.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3">
            <div className="mr-2 text-[12px] font-semibold text-orange-900">
              已選 {selectedItems.length} 篇
            </div>
            <button
              onClick={() => runBulkAction('批次核查', selectedEligible.factCheck, (id) => articlesApi.factCheck(id))}
              disabled={bulkAction !== null || selectedEligible.factCheck.length === 0}
              className="rounded-lg bg-white px-3 py-2 text-[11px] font-semibold text-blue-700 border border-blue-200 disabled:opacity-50"
            >
              {bulkAction === '批次核查' ? '處理中…' : `批次核查 (${selectedEligible.factCheck.length})`}
            </button>
            <button
              onClick={() => runBulkAction('批次核准', selectedEligible.approve, (id) => articlesApi.approve(id))}
              disabled={bulkAction !== null || selectedEligible.approve.length === 0}
              className="rounded-lg bg-white px-3 py-2 text-[11px] font-semibold text-emerald-700 border border-emerald-200 disabled:opacity-50"
            >
              {bulkAction === '批次核准' ? '處理中…' : `批次核准 (${selectedEligible.approve.length})`}
            </button>
            <button
              onClick={() => runBulkAction('批次發布', selectedEligible.publish, (id) => articlesApi.publish(id))}
              disabled={bulkAction !== null || selectedEligible.publish.length === 0}
              className="rounded-lg bg-white px-3 py-2 text-[11px] font-semibold text-green-700 border border-green-200 disabled:opacity-50"
            >
              {bulkAction === '批次發布' ? '處理中…' : `批次發布 (${selectedEligible.publish.length})`}
            </button>
            <button
              onClick={() => runBulkAction('批次退回', selectedEligible.reject, (id) => articlesApi.reject(id))}
              disabled={bulkAction !== null || selectedEligible.reject.length === 0}
              className="rounded-lg bg-white px-3 py-2 text-[11px] font-semibold text-red-700 border border-red-200 disabled:opacity-50"
            >
              {bulkAction === '批次退回' ? '處理中…' : `批次退回 (${selectedEligible.reject.length})`}
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="ml-auto rounded-lg border border-gray-200 bg-white px-3 py-2 text-[11px] font-semibold text-gray-600"
            >
              清除選取
            </button>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={items.length > 0 && selectedIds.length === items.length}
                    onChange={(e) => setSelectedIds(e.target.checked ? items.map((item) => item.id) : [])}
                  />
                </th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase">標題</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden lg:table-cell">主題</th>
                <th className="text-center px-4 py-3 font-bold text-gray-500 text-xs uppercase">重要性</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase">審核狀態</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase">事實核查</th>
                <th className="text-right px-4 py-3 font-bold text-gray-500 text-xs uppercase">操作</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">載入中…</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8">
                  <AdminEmptyState
                    icon={Search}
                    title={counts.total === 0 ? '目前沒有文章' : '沒有符合條件的文章'}
                    description={counts.total === 0 ? '先到流水線或 AI 編輯室產生稿件，文章庫才會開始累積資料。' : '請調整搜尋或篩選條件後再試一次。'}
                    compact
                  />
                </td></tr>
              ) : items.map(article => {
                const topicsArr = toTopicsArray(article.topics)
                const isChecking = checkingId === article.id
                const isWriting = writingId === article.id
                const fcResult = article.fact_check_result
                const draftReady = hasEditorialDraft(article)
                const canApprove = fcResult?.status === 'pass' && article.review_status !== 'approved' && article.review_status !== 'published'
                const canPublish = article.review_status === 'approved'

                return (
                  <React.Fragment key={article.id}>
                    <tr className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-3 align-top">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(article.id)}
                          onChange={(e) => {
                            setSelectedIds((current) => e.target.checked
                              ? [...current, article.id]
                              : current.filter((id) => id !== article.id))
                          }}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <p title={article.title} className="font-semibold text-gray-900 line-clamp-2 max-w-sm leading-relaxed">{article.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-xs text-gray-400 line-clamp-1">{article.source}</p>
                          {draftReady && (
                            <span className="text-[9px] font-medium text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded">
                              已成稿
                            </span>
                          )}
                          {article.source_region && REGION_LABELS[article.source_region] && (
                            <span className="text-[9px] font-medium text-blue-600 bg-blue-50 px-1 py-0.5 rounded">
                              {REGION_LABELS[article.source_region]}
                            </span>
                          )}
                          {getContentTypeLabel(article) && (
                            <span className="text-[9px] font-medium text-orange-700 bg-orange-50 px-1 py-0.5 rounded">
                              {getContentTypeLabel(article)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {topicsArr.slice(0, 2).map((t, i) => <TopicBadge key={`${t}-${i}`} topic={t} />)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <ScoreDot score={article.importance_score} />
                      </td>
                      <td className="px-4 py-3">
                        <ReviewBadge status={article.review_status || 'draft'} />
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setExpandedFc(expandedFc === article.id ? null : article.id)}
                          className="cursor-pointer"
                        >
                          <FactCheckBadge result={fcResult} />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Write draft */}
                          <button
                            onClick={() => writeDraftMut.mutate(article.id)}
                            disabled={isWriting || article.review_status === 'published'}
                            className="text-[10px] font-bold px-2 py-1 rounded bg-violet-50 text-violet-700 hover:bg-violet-100 disabled:opacity-50 flex items-center gap-1"
                            title={draftReady ? '重新產生長篇成稿' : '產生長篇成稿'}
                          >
                            {isWriting ? <Loader2 size={10} className="animate-spin" /> : <PenLine size={10} />}
                            {draftReady ? '重寫' : '撰稿'}
                          </button>
                          {/* Fact check */}
                          <button
                            onClick={() => factCheckMut.mutate(article.id)}
                            disabled={isChecking || isWriting}
                            className="text-[10px] font-bold px-2 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50 flex items-center gap-1"
                            title="執行事實核查"
                          >
                            {isChecking ? <Loader2 size={10} className="animate-spin" /> : <ShieldCheck size={10} />}
                            核查
                          </button>
                          {/* Approve */}
                          {canApprove && (
                            <button
                              onClick={() => approveMut.mutate(article.id)}
                              className="text-[10px] font-bold px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center gap-1"
                              title="核准文章"
                            >
                              <CheckCircle size={10} />
                              核准
                            </button>
                          )}
                          {/* Publish */}
                          {canPublish && (
                            <button
                              onClick={() => publishMut.mutate(article.id)}
                              className="text-[10px] font-bold px-2 py-1 rounded bg-green-50 text-green-700 hover:bg-green-100 flex items-center gap-1"
                              title="發布文章"
                            >
                              <Play size={10} />
                              發布
                            </button>
                          )}
                          {/* Reject */}
                          {article.review_status !== 'rejected' && article.review_status !== 'draft' && (
                            <button
                              onClick={() => rejectMut.mutate(article.id)}
                              className="text-[10px] font-bold px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 flex items-center gap-1"
                              title="退回文章"
                            >
                              <XCircle size={10} />
                              退回
                            </button>
                          )}
                          {/* View */}
                          {article.url && article.url.startsWith('http') && (
                            <a href={article.url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-blue-600 p-1">
                              <ExternalLink size={13} />
                            </a>
                          )}
                          {/* Edit */}
                          <button onClick={() => setEditing(article)} className="text-gray-400 hover:text-[#E85D04] p-1">
                            <Pencil size={13} />
                          </button>
                          {/* Delete */}
                          <button onClick={() => setConfirmDelete(article)} className="text-gray-400 hover:text-red-600 p-1">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedFc === article.id && (
                      <tr>
                        <td colSpan={7} className="px-4 pb-4">
                          <FactCheckDetail result={fcResult} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}
