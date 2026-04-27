'use client'

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import AdminLayout from '@/components/admin/AdminLayout'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'
import {
  AdminPageHeader,
  AdminPageGuide,
  AdminStatCard,
  AdminEmptyState,
  AdminErrorBanner,
  AdminLinkButton,
} from '@/components/admin/AdminUI'
import { newsletters as nlApi } from '@/api/client'
import { admin } from '@/api/client'
import NewsletterTemplate from '@/components/newsletter/NewsletterTemplate'
import { formatNewsletterError } from '@/utils/newsletterErrors'
import {
  FileText, Send, Eye, Edit3, CheckCircle, Clock,
  Zap, RefreshCw, ChevronRight, Mail, Calendar,
  Users, BarChart2, X, Check, AlertCircle
} from 'lucide-react'

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeStr(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('zh-TW', {
    month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function StatusBadge({ nl }) {
  if (nl.sent_at)    return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-700">已送出</span>
  if (nl.status === 'review_passed' || nl.status === 'manual_check_passed') return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-100 text-blue-700">審查通過</span>
  if (nl.status === 'review_failed') return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-100 text-red-700">審查未通過</span>
  return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-700">草稿</span>
}

function getNewsletterPreview(nl) {
  const lines = (nl.content || '').split('\n').map((line) => line.trim()).filter(Boolean)
  const previewLine = lines.find((line) => line !== nl.subject) || lines[1] || lines[0] || '尚無摘要'
  return previewLine.length > 90 ? `${previewLine.slice(0, 90)}…` : previewLine
}

// ── Workflow steps ────────────────────────────────────────────────────────────

const WORKFLOW_STEPS = [
  { id: 1, label: 'AI 生成草稿', icon: Zap, desc: '電子報記者 Agent 根據本週文章自動撰寫' },
  { id: 2, label: '品質審查', icon: CheckCircle, desc: '審查員 Agent 檢查事實密度與可讀性' },
  { id: 3, label: '總編輯核准', icon: Edit3, desc: '你審閱並微調草稿內容' },
  { id: 4, label: '發送出去', icon: Send, desc: '送達所有訂閱讀者信箱' },
]

function WorkflowBar({ currentStep }) {
  return (
    <div className="flex items-center gap-0 mb-6">
      {WORKFLOW_STEPS.map((step, i) => {
        const Icon = step.icon
        const done = currentStep > step.id
        const active = currentStep === step.id
        return (
          <React.Fragment key={step.id}>
            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] transition-all ${
              done   ? 'text-emerald-700 bg-emerald-50' :
              active ? 'text-[#E85D04] bg-orange-50 font-semibold' :
                       'text-gray-400 bg-gray-50'
            }`}>
              <Icon size={13} />
              <span className="hidden sm:inline">{step.label}</span>
            </div>
            {i < WORKFLOW_STEPS.length - 1 && (
              <ChevronRight size={13} className={done ? 'text-emerald-400' : 'text-gray-300'} />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}

// ── Preview modal ─────────────────────────────────────────────────────────────

function PreviewModal({ nl, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h2 className="font-bold text-[15px]">電子報預覽</h2>
            <p className="text-[11px] text-gray-500 mt-0.5">{nl.subject || '（無主旨）'}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        <div className="overflow-y-auto flex-1 p-4">
          <NewsletterTemplate content={nl.content} subject={nl.subject} />
        </div>
      </div>
    </div>
  )
}

// ── Edit modal ────────────────────────────────────────────────────────────────

function EditModal({ nl, onClose, onSave }) {
  const [subject, setSubject] = useState(nl.subject || '')
  const [content, setContent] = useState(nl.content || '')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    try { await onSave({ subject, content }); onClose() }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b">
          <h2 className="font-bold text-[15px]">編輯電子報</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="block text-[12px] font-semibold text-gray-700 mb-1">主旨</label>
            <input
              value={subject}
              onChange={e => setSubject(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#E85D04]/30"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-gray-700 mb-1">內容</label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={16}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[12px] font-mono focus:outline-none focus:ring-2 focus:ring-[#E85D04]/30 resize-none"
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

// ── Send confirm dialog ───────────────────────────────────────────────────────

function SendConfirm({ nl, onClose, onConfirm, sending }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
        <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <Send size={20} className="text-amber-600" />
        </div>
        <h2 className="font-bold text-[16px] text-center mb-2">確認發送電子報？</h2>
        <p className="text-[13px] text-gray-600 text-center mb-1">
          主旨：{nl.subject || '（無主旨）'}
        </p>
        <p className="text-[12px] text-gray-400 text-center mb-6">
          發送後無法撤回，請確認內容無誤
        </p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-[13px] text-gray-600 hover:bg-gray-50">
            取消
          </button>
          <button
            onClick={onConfirm}
            disabled={sending}
            className="flex-1 py-2.5 bg-[#E85D04] text-white font-bold rounded-lg text-[13px] hover:bg-[#d44f00] disabled:opacity-50"
          >
            {sending ? '發送中…' : '確認發送'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Newsletter row ────────────────────────────────────────────────────────────

function NewsletterRow({ nl, isSelected, onSelect, onPreview, onEdit, onSend }) {
  const getWorkflowStep = (nl) => {
    if (nl.sent_at) return 4
    if (nl.status === 'review_passed' || nl.status === 'manual_check_passed') return 3
    return 2
  }
  const step = getWorkflowStep(nl)

  return (
    <div
      onClick={() => onSelect(nl.id)}
      className={`border rounded-xl p-4 cursor-pointer transition-all ${
        isSelected
          ? 'border-[#E85D04] bg-orange-50/50 shadow-sm'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge nl={nl} />
            <span className="text-[11px] text-gray-400">
              {nl.sent_at ? timeStr(nl.sent_at) : `草稿建立 ${timeStr(nl.created_at)}`}
            </span>
          </div>
          <h3 className="font-semibold text-[13px] text-gray-900 truncate">
            {nl.subject || nl.content?.split('\n')[0] || '（無主旨）'}
          </h3>
          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-500">
            {getNewsletterPreview(nl)}
          </p>
          <p className="text-[11px] text-gray-400 mt-1">
            約 {nl.content?.length || 0} 字
            {nl.status === 'review_failed' ? ' · 建議先修正後再送審' : nl.sent_at ? ' · 已完成發送' : ' · 待總編確認'}
          </p>
        </div>
        {/* Workflow progress dots */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {[1, 2, 3, 4].map(s => (
            <div key={s} className={`w-1.5 h-1.5 rounded-full ${s <= step ? 'bg-[#E85D04]' : 'bg-gray-200'}`} />
          ))}
        </div>
      </div>

      {/* Action buttons */}
      {isSelected && (
        <div className="flex gap-2 mt-3 pt-3 border-t border-orange-100">
          <button
            onClick={e => { e.stopPropagation(); onPreview(nl) }}
            className="flex items-center gap-1.5 text-[11px] px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
          >
            <Eye size={11} />
            預覽
          </button>
          {!nl.sent_at && (
            <>
              <button
                onClick={e => { e.stopPropagation(); onEdit(nl) }}
                className="flex items-center gap-1.5 text-[11px] px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
              >
                <Edit3 size={11} />
                編輯
              </button>
              <button
                onClick={e => { e.stopPropagation(); onSend(nl) }}
                className="flex items-center gap-1.5 text-[11px] px-3 py-1.5 bg-[#E85D04] text-white font-semibold rounded-lg hover:bg-[#d44f00] ml-auto"
              >
                <Send size={11} />
                發送
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AdminNewsletterDesk() {
  const qc = useQueryClient()
  const [selectedId, setSelectedId] = useState(null)
  const [previewNl, setPreviewNl] = useState(null)
  const [editNl, setEditNl] = useState(null)
  const [sendNl, setSendNl] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [tab, setTab] = useState('drafts')

  const { data, isLoading, isFetched } = useQuery({
    queryKey: ['newsletters'],
    queryFn: () => nlApi.list(),
    refetchInterval: 20000,
  })

  const { data: readersData, isFetched: readersFetched } = useQuery({
    queryKey: ['admin-readers'],
    queryFn: () => admin.readers(),
  })

  const drafts = (data?.items || []).filter(n => !n.sent_at)
  const sent   = (data?.items || []).filter(n => n.sent_at)

  const [nlError, setNlError] = useState(null)
  const handleNlError = (label) => (err) => {
    const msg = formatNewsletterError(err)
    setNlError(`${label}：${msg}`)
    setTimeout(() => setNlError(null), 6000)
  }

  const generateMutation = useMutation({
    mutationFn: () => nlApi.generate(),
    onMutate: () => setGenerating(true),
    onSettled: () => {
      setGenerating(false)
      qc.invalidateQueries({ queryKey: ['newsletters'] })
    },
    onError: handleNlError('生成草稿'),
  })

  const saveMutation = useMutation({
    mutationFn: ({ id, data }) => nlApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['newsletters'] }),
    onError: handleNlError('儲存'),
  })

  const sendMutation = useMutation({
    mutationFn: (id) => nlApi.send(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['newsletters'] })
      setSendNl(null)
    },
    onError: handleNlError('發送'),
  })

  const displayList = tab === 'drafts' ? drafts : sent
  const selectedNl = (data?.items || []).find(n => n.id === selectedId)
  const estimatedReaders = readersData?.items?.length ?? 0

  // Determine overall workflow step based on drafts
  const focusNewsletter = selectedNl || drafts[0] || sent[0] || null
  const currentWorkflowStep = !focusNewsletter
    ? 1
    : focusNewsletter.sent_at
      ? 4
      : focusNewsletter.status === 'review_passed' || focusNewsletter.status === 'manual_check_passed'
        ? 3
        : 2

  if (!isFetched || !readersFetched) {
    return (
      <AdminLayout>
        <AdminPageSkeleton statCount={3} sectionCount={1} />
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <AdminErrorBanner message={nlError} />
      <div className="p-6 max-w-[1000px] mx-auto">

        <AdminPageHeader
          title="電子報台"
          description={`${drafts.length} 份草稿等待編修或核准，${sent.length} 份已完成發送。${focusNewsletter ? `目前焦點：${focusNewsletter.subject || '未命名草稿'}` : ''}`}
          actions={(
            <button
              onClick={() => generateMutation.mutate()}
              disabled={generating}
              className="flex items-center gap-2 rounded-lg bg-[#E85D04] px-4 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#d44f00] disabled:opacity-50"
            >
              {generating ? (
                <><RefreshCw size={14} className="animate-spin" />生成中…</>
              ) : (
                <><Zap size={14} />AI 生成新草稿</>
              )}
            </button>
          )}
        />

        <AdminPageGuide storageKey="newsletter-desk" title="電子報台：從草稿到發送的一站式管理">
          AI 會根據本期已發布文章，自動起草電子報內容（摘要、引言、重點段落）。你只需要在這裡做三件事：
          <br />
          <strong>① 點開草稿</strong> — 預覽 AI 撰寫的電子報全文，確認主旨與開場白是否符合你的語氣。
          <strong>② 編輯調整</strong> — 不滿意的段落可以直接修改，或點「重新生成」讓 AI 重來。
          <strong>③ 核准發送</strong> — 確認無誤後點「發送給讀者」，系統會自動寄出並記錄開信率。
          <br /><br />
          上方流程圖會即時顯示目前進行到哪一步。若電子報顯示「審查未通過」，代表 AI 自動查核發現引用或數字問題，點進去查看詳情後可決定是否修正再送。
        </AdminPageGuide>

        {/* Workflow bar */}
        <WorkflowBar currentStep={currentWorkflowStep} />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 mb-6">
          {[
            { icon: FileText, label: '待發草稿', value: drafts.length, accent: 'amber', hint: drafts.length > 0 ? '建議先點開最新草稿確認主旨與開頭段。' : '目前沒有待發草稿。' },
            { icon: Send, label: '已送出', value: sent.length, accent: 'emerald', hint: sent.length > 0 ? `最新一封發送於 ${timeStr(sent[0]?.sent_at)}` : '尚未有發送記錄。' },
            { icon: Mail, label: '預估觸及', value: estimatedReaders || '—', accent: 'blue', hint: estimatedReaders > 0 ? '以目前後台讀者資料數作為預估收件對象。' : '尚無讀者資料，發送時將視實際名單而定。' },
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

        {/* Tab bar */}
        <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-lg w-fit">
          {[
            { id: 'drafts', label: `草稿 ${drafts.length}` },
            { id: 'sent',   label: `已送出 ${sent.length}` },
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

        {/* Newsletter list */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="animate-pulse rounded-2xl border border-gray-200 bg-white p-4">
                <div className="mb-2 h-4 w-40 rounded bg-slate-200" />
                <div className="mb-2 h-3 w-3/4 rounded bg-slate-100" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : displayList.length === 0 ? (
          <AdminEmptyState
            icon={Mail}
            title={tab === 'drafts' ? '目前沒有草稿' : '尚未發送任何電子報'}
            description={tab === 'drafts'
              ? '點擊「AI 生成新草稿」讓電子報記者先起草，或回到收件匣確認是否已有待發草稿。'
              : '第一封送出後，這裡會保留發送記錄與後續追蹤。'}
            primaryAction={tab === 'drafts' ? <AdminLinkButton href="/admin" tone="soft">回到收件匣</AdminLinkButton> : null}
          />
        ) : (
          <div className="space-y-3">
            {displayList.map(nl => (
              <NewsletterRow
                key={nl.id}
                nl={nl}
                isSelected={selectedId === nl.id}
                onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
                onPreview={setPreviewNl}
                onEdit={setEditNl}
                onSend={setSendNl}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      {previewNl && <PreviewModal nl={previewNl} onClose={() => setPreviewNl(null)} />}
      {editNl && (
        <EditModal
          nl={editNl}
          onClose={() => setEditNl(null)}
          onSave={(data) => saveMutation.mutateAsync({ id: editNl.id, data })}
        />
      )}
      {sendNl && (
        <SendConfirm
          nl={sendNl}
          onClose={() => setSendNl(null)}
          onConfirm={() => sendMutation.mutate(sendNl.id)}
          sending={sendMutation.isPending}
        />
      )}
    </AdminLayout>
  )
}
