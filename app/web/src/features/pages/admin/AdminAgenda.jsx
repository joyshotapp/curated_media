'use client'

/**
 * 選題局 — Editorial Agenda
 *
 * 總編輯每期的選題決策中心。
 * 三步驟流程：
 *   1. AI 掃描系統現有文章，主動提出「本週值得追蹤的議題」
 *   2. 總編輯從建議中挑選、或直接手動加入自己的焦點
 *   3. 確認本期焦點 → 自動同步到 AI 電子報生成的優先主題
 */
import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import AdminLayout from '@/components/admin/AdminLayout'
import { AdminAgendaSkeleton } from '@/components/admin/AdminSkeletons'
import { AdminErrorBanner, AdminPageGuide } from '@/components/admin/AdminUI'
import { admin } from '@/api/client'
import {
  Lightbulb, Target, Plus, X, Check, RefreshCw,
  TrendingUp, FileText, Sparkles, Edit3,
  Info, Zap, Globe, BrainCircuit, Clock3
} from 'lucide-react'

const REGION_OPTIONS = [
  { key: 'north_america', label: '北美' },
  { key: 'europe', label: '歐洲' },
  { key: 'northeast_asia', label: '東北亞' },
  { key: 'southeast_asia', label: '東南亞' },
  { key: 'greater_china', label: '大中華' },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

function getWeekLabel() {
  const now = new Date()
  const week = Math.ceil((now - new Date(now.getFullYear(), 0, 1)) / 604800000)
  return `${now.getFullYear()} 第 ${week} 週`
}

const DEFAULT_REGION_MIX = {
  north_america: 35,
  europe: 20,
  northeast_asia: 25,
  southeast_asia: 15,
  greater_china: 5,
}

function formatScanTime(iso) {
  if (!iso) return '尚未掃描'
  return new Date(iso).toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function AgendaStatCard({ icon: Icon, label, value, hint, accent = 'orange' }) {
  const accentClasses = {
    orange: 'text-[#E85D04] bg-orange-50 border-orange-100',
    blue: 'text-blue-600 bg-blue-50 border-blue-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    violet: 'text-violet-600 bg-violet-50 border-violet-100',
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${accentClasses[accent] || accentClasses.orange}`}>
          <Icon size={16} />
        </div>
        <div className="text-right">
          <div className="text-[11px] font-semibold tracking-wide text-gray-400 uppercase">{label}</div>
          <div className="text-[24px] font-black text-gray-900">{value}</div>
        </div>
      </div>
      <div className="text-[11px] leading-relaxed text-gray-500">{hint}</div>
    </div>
  )
}

// ── AI suggestion card ────────────────────────────────────────────────────────

function SuggestionCard({ suggestion, isSelected, onToggle }) {
  const heat = suggestion.avg_importance >= 8 ? 'high'
    : suggestion.avg_importance >= 6 ? 'mid' : 'low'

  return (
    <div
      onClick={onToggle}
      className={`relative border rounded-xl p-4 cursor-pointer transition-all select-none ${
        isSelected
          ? 'border-[#E85D04] bg-orange-50/60 shadow-sm'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
      }`}
    >
      {/* Heat badge */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide ${
          heat === 'high' ? 'bg-red-50 text-red-600' :
          heat === 'mid'  ? 'bg-amber-50 text-amber-700' :
                            'bg-gray-100 text-gray-500'
        }`}>
          {heat === 'high' ? '🔥 高熱度' : heat === 'mid' ? '📈 持續發展' : '📌 值得關注'}
        </span>
        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
          isSelected ? 'border-[#E85D04] bg-[#E85D04]' : 'border-gray-300'
        }`}>
          {isSelected && <Check size={11} className="text-white" />}
        </div>
      </div>

      {/* Topic name */}
      <h3 className="font-black text-[16px] text-gray-900 mb-1">{suggestion.topic}</h3>

      {/* Stats row */}
      <div className="flex items-center gap-3 text-[11px] text-gray-500 mb-2">
        <span className="flex items-center gap-1">
          <FileText size={10} />
          {suggestion.article_count} 篇
        </span>
        <span className="flex items-center gap-1">
          <TrendingUp size={10} />
          平均重要度 {suggestion.avg_importance}
        </span>
      </div>

      {/* AI angle hint */}
      {suggestion.angle_hint && (
        <div className="text-[11.5px] text-gray-600 bg-gray-50 rounded-lg px-3 py-1.5 leading-relaxed">
          <span className="text-[10px] font-bold text-[#E85D04] mr-1">AI 建議角度</span>
          {suggestion.angle_hint}
        </div>
      )}

      {/* Top article */}
      {suggestion.top_title && (
        <p className="text-[10.5px] text-gray-400 mt-2 line-clamp-1">
          代表文章：{suggestion.top_title}
        </p>
      )}
    </div>
  )
}

// ── Manual topic input ────────────────────────────────────────────────────────

function ManualTopicInput({ onAdd }) {
  const [value, setValue] = useState('')

  function handleAdd() {
    const v = value.trim()
    if (v) { onAdd(v); setValue('') }
  }

  return (
    <div className="flex gap-2">
      <input
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAdd() } }}
        placeholder="輸入你想關注的議題（例：台灣大選、碳中和）"
        className="flex-1 text-[13px] border border-dashed border-[#E85D04]/50 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#E85D04] bg-orange-50/30 placeholder:text-gray-400"
      />
      <button
        onClick={handleAdd}
        disabled={!value.trim()}
        className="flex items-center gap-1.5 px-4 py-2.5 bg-[#E85D04] text-white font-semibold rounded-xl text-[13px] hover:bg-[#d44f00] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Plus size={14} />
        加入
      </button>
    </div>
  )
}

// ── Focus topic tag ───────────────────────────────────────────────────────────

function FocusTag({ topic, onRemove, isFromAI }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold ${
      isFromAI
        ? 'bg-[#E85D04] text-white'
        : 'bg-gray-800 text-white'
    }`}>
      {isFromAI && <Sparkles size={11} />}
      {topic}
      <button
        onClick={() => onRemove(topic)}
        className="opacity-70 hover:opacity-100 ml-0.5"
      >
        <X size={11} />
      </button>
    </span>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AdminAgenda() {
  const qc = useQueryClient()
  const [editingAngle, setEditingAngle] = useState(false)
  const [angleText, setAngleText] = useState('')
  const [angleDirty, setAngleDirty] = useState(false)
  const [pendingTopics, setPendingTopics] = useState(null)
  const [regionMix, setRegionMix] = useState(null)
  const [agendaError, setAgendaError] = useState('')

  const handleAgendaError = (label) => (err) => {
    const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '操作失敗'
    setAgendaError(`${label}：${msg}`)
    setTimeout(() => setAgendaError(''), 6000)
  }

  const { data: agenda, isLoading, isFetching } = useQuery({
    queryKey: ['admin-agenda'],
    queryFn: () => admin.getAgenda(),
    staleTime: 0,
  })

  const refreshMutation = useMutation({
    mutationFn: () => admin.refreshAgenda(),
    onSuccess: (response) => {
      if (response?.agenda) {
        qc.setQueryData(['admin-agenda'], response.agenda)
      }
    },
    onError: handleAgendaError('重新分析'),
  })

  // Use local pending state if user has made changes; otherwise use server data
  const focusTopics = pendingTopics ?? agenda?.focus_topics ?? []
  const aiSuggestions = agenda?.ai_suggestions ?? []

  // Track which topics came from AI suggestions
  const aiTopicSet = new Set(aiSuggestions.map(s => s.topic))

  const saveMutation = useMutation({
    mutationFn: (data) => admin.updateAgenda(data),
    onSuccess: () => {
      setPendingTopics(null)
      setEditingAngle(false)
      setAngleDirty(false)
      setRegionMix(null)
      qc.invalidateQueries({ queryKey: ['admin-agenda'] })
      qc.invalidateQueries({ queryKey: ['admin-settings'] })
    },
    onError: handleAgendaError('儲存本期焦點')
  })

  function toggleAISuggestion(topic) {
    const current = pendingTopics ?? agenda?.focus_topics ?? []
    if (current.includes(topic)) {
      setPendingTopics(current.filter(t => t !== topic))
    } else {
      setPendingTopics([...current, topic])
    }
  }

  function addManualTopic(topic) {
    const current = pendingTopics ?? agenda?.focus_topics ?? []
    if (!current.includes(topic)) {
      setPendingTopics([...current, topic])
    }
  }

  function removeTopic(topic) {
    const current = pendingTopics ?? agenda?.focus_topics ?? []
    setPendingTopics(current.filter(t => t !== topic))
  }

  function handleConfirm() {
    const angle = angleDirty ? angleText : (agenda?.editorial_angle || '')
    const payload = {
      focus_topics: focusTopics,
      editorial_angle: angle,
      issue_label: agenda?.issue_label || getWeekLabel(),
    }
    if (regionMix) payload.region_mix = regionMix
    saveMutation.mutate(payload)
  }

  const hasChanges = pendingTopics !== null || regionMix !== null || (angleDirty && angleText !== (agenda?.editorial_angle || ''))
  const articlePoolSize = agenda?.article_pool_size ?? 0

  if (isLoading) {
    return (
      <AdminLayout>
        <AdminAgendaSkeleton />
      </AdminLayout>
    )
  }

  // Sort: high importance first
  const sortedSuggestions = [...aiSuggestions].sort((a, b) => b.avg_importance - a.avg_importance)
  const currentRegionMix = regionMix || agenda?.region_mix || DEFAULT_REGION_MIX

  return (
    <AdminLayout>
      <AdminErrorBanner message={agendaError} />
      <div className="p-6 max-w-[900px] mx-auto">

        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-[22px] font-black text-gray-900">選題局</h1>
              <span className="text-[11px] font-bold text-[#E85D04] bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                {agenda?.issue_label || getWeekLabel()}
              </span>
              {agenda?.updated_at && (
                <span className="text-[11px] text-gray-400">
                  上次確認 {new Date(agenda.updated_at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>
            <p className="text-[13px] text-gray-500">
              決定本期電子報的報導方向。AI 會根據目前資料池內的文章重新聚合焦點，並保留你的人工作業空間。
            </p>
          </div>
          <button
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
            className="flex items-center gap-1.5 text-[12px] text-gray-600 bg-white border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw size={12} className={refreshMutation.isPending ? 'animate-spin' : ''} />
            {refreshMutation.isPending ? '重新分析中…' : '重新分析本週議題'}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 mb-6">
          <AgendaStatCard
            icon={FileText}
            label="資料池文章"
            value={articlePoolSize}
            hint={articlePoolSize > 0 ? 'AI 會從這批文章聚合出本週焦點。' : '目前資料池為空，無法生成自動選題。'}
            accent="blue"
          />
          <AgendaStatCard
            icon={BrainCircuit}
            label="AI 建議"
            value={sortedSuggestions.length}
            hint={sortedSuggestions.length > 0 ? '已依文章數與重要度排序，方便總編輯快速挑選。' : '目前還沒有可聚合的建議，請先累積稿件或手動指定。'}
            accent="orange"
          />
          <AgendaStatCard
            icon={Target}
            label="已選焦點"
            value={focusTopics.length}
            hint={focusTopics.length > 0 ? `這些主題會優先餵給電子報記者 Agent。` : '尚未確認本期焦點，電子報會回退使用白名單主題。'}
            accent="emerald"
          />
          <AgendaStatCard
            icon={Clock3}
            label="最後掃描"
            value={agenda?.last_scanned_at ? new Date(agenda.last_scanned_at).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) : '—'}
            hint={agenda?.last_scanned_at ? `${formatScanTime(agenda.last_scanned_at)} 更新` : '還沒有掃描紀錄'}
            accent="violet"
          />
        </div>

        {/* ── How it works ── */}
        <AdminPageGuide storageKey="agenda" title="選題局：決定這一期電子報聚焦的議題方向">
          AI 會掃描目前系統內的 <strong>{articlePoolSize} 篇文章</strong>，分析哪些議題正在累積質量與數量，主動推薦本期值得深耕的方向。
          <br /><br />
          <strong>三步驟操作：</strong>
          ① 查看左側「AI 本週議題雷達」，了解各議題目前的文章數量與重要度評分。
          ② 點選你認同的議題，加入右側「本期焦點」。也可以手動輸入自己的議題關鍵字。
          ③ 點「確認本期焦點」，AI 撰稿員下次生成電子報時就會優先納入這些方向。每期焦點完全獨立，下一期可以全部更換。
        </AdminPageGuide>
        <div className="-mt-2 mb-6 flex flex-wrap gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-blue-700">
            <RefreshCw size={11} className={isFetching ? 'animate-spin' : ''} />
            {isFetching ? '正在同步最新建議' : '目前畫面已是最新建議'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-blue-700">
            <Clock3 size={11} />
            最後 AI 掃描：{formatScanTime(agenda?.last_scanned_at)}
          </span>
        </div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-6">

          {/* ── Left: AI suggestions ── */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Sparkles size={15} className="text-[#E85D04]" />
              <h2 className="font-bold text-[14px] text-gray-900">AI 本週選題靈感</h2>
              <span className="text-[11px] text-gray-400">
                — 點選想追蹤的議題
              </span>
            </div>

            {sortedSuggestions.length === 0 ? (
              <div className="border-2 border-dashed border-gray-200 rounded-xl py-10 px-5 text-center bg-white">
                <Lightbulb size={28} className="text-gray-300 mx-auto mb-3" />
                <p className="text-[13px] font-semibold text-gray-600">
                  {articlePoolSize === 0 ? '目前資料池沒有文章，AI 還無法產生本週選題' : '這批文章尚未聚合出可用的主題建議'}
                </p>
                <p className="text-[12px] text-gray-400 mt-1 leading-relaxed max-w-md mx-auto">
                  {articlePoolSize === 0
                    ? '先讓情報員或流水線累積文章，再回來重新分析；你也可以直接手動指定本期焦點。'
                    : '你仍可先手動輸入議題，或在更多文章進來後再重新分析一次。'}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    onClick={() => refreshMutation.mutate()}
                    disabled={refreshMutation.isPending}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[12px] font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <RefreshCw size={12} className={refreshMutation.isPending ? 'animate-spin' : ''} />
                    重新分析
                  </button>
                  <Link
                    href="/admin/pipeline"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-[12px] font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    去流水線查看稿件
                  </Link>
                  <Link
                    href="/admin/agents"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    去 AI 編輯室確認 Agent
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {sortedSuggestions.map(s => (
                  <SuggestionCard
                    key={s.topic}
                    suggestion={s}
                    isSelected={focusTopics.includes(s.topic)}
                    onToggle={() => toggleAISuggestion(s.topic)}
                  />
                ))}
              </div>
            )}

            {/* Manual input */}
            <div className="mt-5">
              <div className="flex items-center gap-2 mb-2">
                <Edit3 size={13} className="text-gray-500" />
                <span className="text-[12px] font-semibold text-gray-600">自行輸入議題</span>
                <span className="text-[11px] text-gray-400">— AI 沒有建議、但你知道值得關注的</span>
              </div>
              <ManualTopicInput onAdd={addManualTopic} />
            </div>
          </div>

          {/* ── Right: Confirmed focus + editorial note ── */}
          <div>
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden sticky top-6">
              <div className="px-5 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <Target size={14} className="text-[#E85D04]" />
                  <h3 className="font-bold text-[14px] text-gray-900">本期焦點</h3>
                  {hasChanges && (
                    <span className="text-[10px] bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded ml-auto">
                      未儲存
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5">
                {/* Focus tags */}
                {focusTopics.length === 0 ? (
                  <div className="py-6 text-center border-2 border-dashed border-gray-100 rounded-xl">
                    <Target size={20} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-[12px] text-gray-400">尚未選擇本期焦點</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">從左側點選議題</p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {focusTopics.map(topic => (
                      <FocusTag
                        key={topic}
                        topic={topic}
                        isFromAI={aiTopicSet.has(topic)}
                        onRemove={removeTopic}
                      />
                    ))}
                  </div>
                )}

                {/* Editorial note */}
                <div className="mt-4">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                    編輯方向備註
                  </label>
                  {editingAngle ? (
                    <textarea
                      value={angleText}
                      onChange={e => {
                        setAngleText(e.target.value)
                        setAngleDirty(true)
                      }}
                      onBlur={() => setEditingAngle(false)}
                      autoFocus
                      rows={3}
                      placeholder="例：本期從台灣企業視角切入，關注美中貿易戰對供應鏈的實際衝擊..."
                      className="w-full text-[12px] border border-[#E85D04]/40 rounded-lg px-3 py-2 focus:outline-none resize-none bg-orange-50/30"
                    />
                  ) : (
                    <div
                      onClick={() => {
                        setEditingAngle(true)
                        setAngleText(angleDirty ? angleText : (agenda?.editorial_angle || ''))
                      }}
                      className="text-[12px] text-gray-600 bg-gray-50 rounded-lg px-3 py-2.5 cursor-pointer hover:bg-orange-50/30 min-h-[60px] leading-relaxed border border-transparent hover:border-orange-200 transition-all"
                    >
                      {(angleDirty ? angleText : agenda?.editorial_angle) || (
                        <span className="text-gray-400">點擊輸入本期編輯方向…</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Region mix */}
                <div className="mt-4">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                    <Globe size={11} />
                    本期區域配比 (%)
                  </label>
                  <div className="space-y-2">
                    {REGION_OPTIONS.map(r => {
                      return (
                        <div key={r.key} className="flex items-center gap-2">
                          <span className="text-[11px] font-medium text-gray-600 w-12">{r.label}</span>
                          <input
                            type="range" min={0} max={100} step={5}
                            value={currentRegionMix[r.key] || 0}
                            onChange={e => {
                              const newMix = { ...currentRegionMix, [r.key]: Number(e.target.value) }
                              setRegionMix(newMix)
                            }}
                            className="flex-1 h-1.5"
                          />
                          <span className="text-[11px] font-bold text-gray-700 w-8 text-right">
                            {currentRegionMix[r.key] || 0}%
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* How it affects newsletter */}
                {focusTopics.length > 0 && (
                  <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                    <div className="text-[11px] text-emerald-700 leading-relaxed">
                      <Zap size={11} className="inline mr-1 text-emerald-600" />
                      <strong>下次生成電子報時</strong>，電子報記者 Agent 會優先從
                      <strong>「{focusTopics.join('、')}」</strong>
                      相關文章中選材，並依照你設定的區域配比分配內容來源。
                    </div>
                  </div>
                )}

                {/* Confirm button */}
                <button
                  onClick={handleConfirm}
                  disabled={saveMutation.isPending || (focusTopics.length === 0 && !hasChanges)}
                  className="w-full mt-5 py-3 bg-[#E85D04] text-white font-bold rounded-xl text-[13px] hover:bg-[#d44f00] disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  {saveMutation.isPending ? (
                    <><RefreshCw size={14} className="animate-spin" />儲存中…</>
                  ) : saveMutation.isSuccess ? (
                    <><Check size={14} />已確認本期焦點</>
                  ) : (
                    <><Check size={14} />確認本期選題焦點</>
                  )}
                </button>

                {saveMutation.isSuccess && (
                  <p className="text-[11px] text-center text-emerald-600 mt-2">
                    ✓ 已同步至電子報生成優先議題
                  </p>
                )}
              </div>
            </div>

            {/* History hint */}
            {agenda?.updated_at && (
              <div className="mt-3 text-center text-[11px] text-gray-400">
                每期選題互相獨立，下期可完全更換方向
              </div>
            )}
          </div>

        </div>
      </div>
    </AdminLayout>
  )
}
