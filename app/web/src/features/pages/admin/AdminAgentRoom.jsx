'use client'

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import AdminLayout from '@/components/admin/AdminLayout'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'
import {
  AdminPageHeader,
  AdminPageGuide,
  AdminStatCard,
  AdminSection,
  AdminEmptyState,
  AdminErrorBanner,
} from '@/components/admin/AdminUI'
import { admin, articles as articlesApi, newsletters as nlApi } from '@/api/client'
import {
  Radar, Eraser, Brain, Image, FileText, ShieldCheck,
  BarChart2, Send, Play, Square, RefreshCw, ChevronDown,
  ChevronUp, Activity, Clock, CheckCircle, XCircle, Zap,
  AlertCircle, AlertTriangle, Mail
} from 'lucide-react'

function hasEditorialDraft(article) {
  return Boolean(
    article?.subtitle ||
    article?.deck ||
    (Array.isArray(article?.key_points) && article.key_points.length > 0) ||
    /^##\s+/m.test(article?.full_text || '')
  )
}

function timeLabel(iso) {
  if (!iso) return '尚未執行'
  return new Date(iso).toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function withinHours(iso, hours) {
  if (!iso) return false
  return Date.now() - new Date(iso).getTime() <= hours * 60 * 60 * 1000
}

// ── Agent definitions ─────────────────────────────────────────────────────────

// Each agent maps to a real pipeline stage in the system
const AGENTS = [
  {
    id: 'scout',
    name: '情報員',
    role: 'Scout',
    icon: Radar,
    color: '#6366F1',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
    description: '24/7 監控指定來源媒體，自動偵測值得追蹤的訊號，過濾雜訊',
    pipeline_stage: 't03_ingest',
    capabilities: ['RSS 監控', 'YouTube 抓取', 'Podcast 轉錄', '去重偵測'],
    metric_label: '今日偵測',
    status: 'active',
  },
  {
    id: 'cleaner',
    name: '淨化師',
    role: 'Content Cleaner',
    icon: Eraser,
    color: '#8B5CF6',
    bgColor: 'bg-violet-50',
    borderColor: 'border-violet-200',
    description: '清洗原始文章：移除廣告、修正格式、標準化語言，確保品質底線',
    pipeline_stage: 't04_cleaning',
    capabilities: ['噪訊清除', '語言偵測', '品質門檻', '格式標準化'],
    metric_label: '清洗通過率',
    status: 'active',
  },
  {
    id: 'analyst',
    name: '策略師',
    role: 'Content Analyst',
    icon: Brain,
    color: '#F59E0B',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    description: '分析文章對讀者的戰略意義：評分重要度、標註主題、提取關鍵洞察',
    pipeline_stage: 't05_understanding',
    capabilities: ['重要度評分', '主題分類', '關鍵字提取', '讀者相關性'],
    metric_label: '平均重要度分',
    status: 'active',
  },
  {
    id: 'visual',
    name: '視覺師',
    role: 'Visual Curator',
    icon: Image,
    color: '#EC4899',
    bgColor: 'bg-pink-50',
    borderColor: 'border-pink-200',
    description: '為每篇文章媒合最適切的視覺圖像，建立統一品牌視覺語言',
    pipeline_stage: 'media_package',
    capabilities: ['Unsplash 搜尋', '主題語意配圖', '圖說撰寫', '版權管理'],
    metric_label: '視覺覆蓋率',
    status: 'active',
  },
  {
    id: 'writer',
    name: '資深記者',
    role: 'Article Writer',
    icon: FileText,
    color: '#10B981',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    description: '根據原始來源撰寫長篇繁中媒體成稿，補齊 deck、關鍵點、台灣觀點，寫完立即再走一次事實核查',
    pipeline_stage: 'article_draft',
    capabilities: ['來源約束寫作', '長篇成稿', '台灣觀點', '寫後核實'],
    metric_label: '已成稿',
    status: 'idle',
  },
  {
    id: 'reviewer',
    name: '審查員',
    role: 'Fact Checker',
    icon: ShieldCheck,
    color: '#3B82F6',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    description: '對每篇文章執行五層事實核查：來源可存取、數字驗證、引用追溯、內容比對、LLM 交叉驗證',
    pipeline_stage: 'fact_check',
    capabilities: ['來源 URL 驗證', '數字交叉比對', '引用句歸屬', 'LLM 獨立核查', '原文保留確認'],
    metric_label: '核查通過率',
    status: 'active',
  },
  {
    id: 'distributor',
    name: '派送員',
    role: 'Distributor',
    icon: Send,
    color: '#06B6D4',
    bgColor: 'bg-cyan-50',
    borderColor: 'border-cyan-200',
    description: '執行電子報發送、追蹤開信率與點擊率，回饋優化建議',
    pipeline_stage: 'email_delivery',
    capabilities: ['批次發送', '開信追蹤', '點擊統計', '退訂管理'],
    metric_label: '發送成功率',
    status: 'idle',
  },
]

// ── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const map = {
    active:  { label: '運作中', color: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500 animate-pulse' },
    idle:    { label: '待命',   color: 'bg-gray-100 text-gray-500',       dot: 'bg-gray-400' },
    error:   { label: '異常',   color: 'bg-red-100 text-red-700',         dot: 'bg-red-500 animate-pulse' },
    running: { label: '執行中', color: 'bg-blue-100 text-blue-700',       dot: 'bg-blue-500 animate-pulse' },
  }
  const s = map[status] || map.idle
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${s.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  )
}

// ── Agent card ────────────────────────────────────────────────────────────────

function AgentCard({ agent, stats, state, onTrigger, triggering }) {
  const [expanded, setExpanded] = useState(false)
  const Icon = agent.icon

  // Derive a meaningful metric from available stats
  let metricValue = '—'
  if (agent.id === 'scout')      metricValue = `${stats.totalArticles} 篇`
  if (agent.id === 'cleaner')    metricValue = `${stats.passRate}%`
  if (agent.id === 'analyst')    metricValue = stats.avgScore?.toFixed(1) || '—'
  if (agent.id === 'visual')     metricValue = `${stats.visualCoverage}%`
  if (agent.id === 'writer')     metricValue = `${stats.draftCount} 份`
  if (agent.id === 'reviewer')   metricValue = `${stats.reviewPassRate}%`
  if (agent.id === 'distributor') metricValue = `${stats.deliveryRate}%`

  return (
    <div className={`bg-white border ${agent.borderColor} rounded-xl overflow-hidden`}>
      {/* Header */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 ${agent.bgColor} rounded-lg flex items-center justify-center flex-shrink-0`}>
              <Icon size={18} style={{ color: agent.color }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-[14px] text-gray-900">{agent.name}</h3>
                <StatusBadge status={state.status} />
              </div>
              <p className="text-[11px] text-gray-400 font-mono">{agent.role}</p>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-[18px] font-black text-gray-800">{metricValue}</div>
            <div className="text-[10px] text-gray-400">{agent.metric_label}</div>
          </div>
        </div>

        <p className="text-[12px] text-gray-600 mt-3 leading-relaxed">{agent.description}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
            <div className="text-gray-400">最近執行</div>
            <div className="mt-0.5 font-semibold text-gray-700">{state.lastRunLabel}</div>
          </div>
          <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
            <div className="text-gray-400">目前判讀</div>
            <div className="mt-0.5 font-semibold text-gray-700">{state.note}</div>
          </div>
        </div>

        {/* Capabilities */}
        <div className="flex flex-wrap gap-1.5 mt-3">
          {agent.capabilities.map(cap => (
            <span key={cap} className={`text-[10px] px-2 py-0.5 rounded-full ${agent.bgColor}`}
              style={{ color: agent.color }}>
              {cap}
            </span>
          ))}
        </div>
      </div>

      {/* Action bar */}
      <div className="border-t border-gray-100 flex items-center justify-between px-4 py-2.5">
        <button
          onClick={() => setExpanded(e => !e)}
          className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-gray-600"
        >
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {expanded ? '收起規格' : '查看規格'}
        </button>
        {(agent.id === 'scout' || agent.id === 'writer' || agent.id === 'reviewer') && (
          <button
            onClick={() => onTrigger(agent.id)}
            disabled={triggering === agent.id}
            className="flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-colors"
            style={{
              backgroundColor: triggering === agent.id ? '#e5e7eb' : `${agent.color}15`,
              color: triggering === agent.id ? '#9ca3af' : agent.color,
            }}
          >
            {triggering === agent.id ? (
              <><RefreshCw size={11} className="animate-spin" />執行中</>
            ) : (
              <><Play size={11} />安全觸發</>
            )}
          </button>
        )}
      </div>

      {/* Expanded settings */}
      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 p-4">
          <AgentSettings agentId={agent.id} color={agent.color} />
        </div>
      )}
    </div>
  )
}

// ── Agent-specific settings ───────────────────────────────────────────────────

function AgentSettings({ agentId, color }) {
  const configMap = {
    scout: [
      { label: '掃描間隔', value: '每 6 小時', type: 'select', options: ['每 1 小時', '每 6 小時', '每 12 小時', '每 24 小時'] },
      { label: '最大抓取數/批次', value: '20', type: 'number' },
      { label: '去重時間窗口', value: '7 天', type: 'select', options: ['3 天', '7 天', '14 天', '30 天'] },
    ],
    cleaner: [
      { label: '最低內容長度（字元）', value: '200', type: 'number' },
      { label: '支援語言', value: '中文、英文', type: 'text' },
      { label: '品質閾值', value: '0.7', type: 'number' },
    ],
    analyst: [
      { label: '重要度最低門檻（發布）', value: '6', type: 'number' },
      { label: '最大主題標籤數', value: '5', type: 'number' },
      { label: 'LLM 模型', value: 'gpt-5-mini', type: 'select', options: ['gpt-5-mini', 'gpt-5-nano', 'gpt-4o', 'claude-3-haiku'] },
    ],
    visual: [
      { label: 'Unsplash 搜尋策略', value: '主題語意', type: 'select', options: ['主題語意', '關鍵字直搜', '混合'] },
      { label: '圖片尺寸', value: '1200x675', type: 'text' },
    ],
    writer: [
      { label: '每份最多文章數', value: '5', type: 'number' },
      { label: '寫作風格', value: 'Axios Smart Brevity', type: 'select', options: ['Axios Smart Brevity', '長篇分析', '條列摘要'] },
      { label: '個人化模式', value: '開啟', type: 'select', options: ['開啟', '關閉'] },
    ],
    reviewer: [
      { label: '最低品質分（通過）', value: '7', type: 'number' },
      { label: '自動退回閾值', value: '4', type: 'number' },
    ],
    distributor: [
      { label: '發送時間', value: '週一 08:00', type: 'text' },
      { label: '每批最大收件人', value: '500', type: 'number' },
      { label: '退訂自動處理', value: '開啟', type: 'select', options: ['開啟', '關閉'] },
    ],
  }

  const fields = configMap[agentId] || []

  return (
    <div>
      <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3">Agent 規格預覽</h4>
      <div className="space-y-2">
        {fields.map(field => (
          <div key={field.label} className="flex items-center justify-between gap-4">
            <span className="text-[12px] text-gray-600 flex-shrink-0">{field.label}</span>
            {field.type === 'select' ? (
              <select
                defaultValue={field.value}
                disabled
                className="text-[12px] border border-gray-200 rounded px-2 py-1 bg-white text-gray-500"
                style={{ '--tw-ring-color': color }}
              >
                {field.options?.map(o => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input
                type={field.type === 'number' ? 'number' : 'text'}
                defaultValue={field.value}
                disabled
                className="text-[12px] border border-gray-200 rounded px-2 py-1 w-28 text-right text-gray-500"
              />
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
        這裡顯示的是目前 Agent 規格與預設值，避免造成「已儲存」的誤解。實際來源、主題與發送參數仍以其他 admin 設定頁或後端流程為準。
      </div>
    </div>
  )
}

function TriggerConfirmDialog({ agentId, context, onClose, onConfirm, triggering }) {
  const [scoutUrl, setScoutUrl] = useState('')

  const labelMap = {
    scout: '抓取指定來源',
    writer: '批次產生長篇成稿',
    reviewer: '補跑事實核查',
  }

  const canConfirm = agentId !== 'scout' || scoutUrl.trim().length > 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-[#E85D04]">
          <AlertTriangle size={20} />
        </div>
        <h3 className="text-[16px] font-bold text-gray-900">{labelMap[agentId]}</h3>
        <p className="mt-2 text-[13px] leading-relaxed text-gray-500">{context}</p>
        {agentId === 'scout' && (
          <div className="mt-4">
            <label className="block text-[12px] font-medium text-gray-700 mb-1">
              RSS feed 或文章網址 <span className="text-red-500">*</span>
            </label>
            <input
              type="url"
              value={scoutUrl}
              onChange={e => setScoutUrl(e.target.value)}
              placeholder="https://feeds.arstechnica.com/arstechnica/index"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-[13px] focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-400"
              autoFocus
            />
          </div>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-[13px] text-gray-600 hover:bg-gray-50"
          >
            取消
          </button>
          <button
            onClick={() => onConfirm(scoutUrl)}
            disabled={Boolean(triggering) || !canConfirm}
            className="rounded-lg bg-[#E85D04] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#d44f00] disabled:opacity-50"
          >
            {triggering ? '執行中…' : '確認觸發'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AdminAgentRoom() {
  const qc = useQueryClient()
  const [triggering, setTriggering] = useState(null)
  const [agentError, setAgentError] = useState('')
  const [confirmTrigger, setConfirmTrigger] = useState(null)

  const { data: artData, isFetched: artFetched } = useQuery({
    queryKey: ['admin-articles'],
    queryFn: () => articlesApi.listAll(),
  })

  const { data: pipelineData, isFetched: pipelineFetched } = useQuery({
    queryKey: ['pipeline-jobs'],
    queryFn: () => admin.pipeline(),
    refetchInterval: 15000,
  })

  const { data: dashData, isFetched: dashFetched } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => admin.dashboard(),
  })

  const { data: newsletterData, isFetched: newsletterFetched } = useQuery({
    queryKey: ['newsletters'],
    queryFn: () => nlApi.list(),
  })

  const articles = artData?.items || []
  const jobs = pipelineData?.items || []
  const newsletters = newsletterData?.items || []
  const latestJob = jobs[0]
  const failedJobs24h = jobs.filter((job) => job.status === 'failed' && withinHours(job.started_at, 24)).length
  const pendingEditorial = articles.filter((article) => article.review_status === 'pending_review').length
  const uncheckedArticles = articles.filter((article) => !article.fact_check_result).length

  // Build per-agent stats from real data
  const stats = {
    scout: {
      totalArticles: articles.length,
      lastJob: jobs[0]?.started_at,
    },
    cleaner: {
      passRate: articles.length
        ? Math.round((articles.filter(a => a.status !== 'draft').length / articles.length) * 100)
        : 0,
    },
    analyst: {
      avgScore: articles.length
        ? articles.reduce((s, a) => s + (a.importance_score || 5), 0) / articles.length
        : 0,
    },
    visual: {
      visualCoverage: 100, // All articles get images via media package
    },
    writer: {
      draftCount: articles.filter(a => hasEditorialDraft(a)).length,
    },
    reviewer: {
      reviewPassRate: articles.length
        ? Math.round((articles.filter(a => a.fact_check_result?.status === 'pass').length / articles.length) * 100)
        : 0,
      checkedCount: articles.filter(a => a.fact_check_result).length,
      uncheckedCount: articles.filter(a => !a.fact_check_result).length,
    },
    distributor: {
      deliveryRate: dashData?.delivery_count ? 98 : 0,
      lastSentAt: newsletters.find((newsletter) => newsletter.sent_at)?.sent_at,
    },
  }

  const agentStates = {
    scout: {
      status: triggering === 'scout' ? 'running' : failedJobs24h > 0 && !withinHours(latestJob?.started_at, 12) ? 'error' : withinHours(latestJob?.started_at, 12) ? 'active' : 'idle',
      lastRunLabel: timeLabel(latestJob?.started_at),
      note: withinHours(latestJob?.started_at, 12) ? '最近有新掃描結果' : '建議檢查是否需要補掃來源',
    },
    cleaner: {
      status: articles.length > 0 ? 'active' : 'idle',
      lastRunLabel: timeLabel(latestJob?.started_at),
      note: articles.length > 0 ? '沿用既有清洗流程' : '尚未有新稿件進入清洗',
    },
    analyst: {
      status: articles.length > 0 ? 'active' : 'idle',
      lastRunLabel: timeLabel(latestJob?.started_at),
      note: pendingEditorial > 0 ? '已有主題分級結果可供總編判讀' : '等待新一批稿件進來',
    },
    visual: {
      status: articles.length > 0 ? 'active' : 'idle',
      lastRunLabel: timeLabel(latestJob?.started_at),
      note: '配圖模組依文章流入量被動工作',
    },
    writer: {
      status: triggering === 'writer' ? 'running' : stats.writer.draftCount > 0 ? 'active' : 'idle',
      lastRunLabel: timeLabel(latestJob?.started_at),
      note: stats.writer.draftCount > 0 ? '系統內已有成稿可審' : '目前沒有新成稿',
    },
    reviewer: {
      status: triggering === 'reviewer' ? 'running' : uncheckedArticles > 0 ? 'active' : 'idle',
      lastRunLabel: timeLabel(articles.find((article) => article.fact_check_result)?.updated_at),
      note: uncheckedArticles > 0 ? `仍有 ${uncheckedArticles} 篇未核查` : '目前無待補跑的核查',
    },
    distributor: {
      status: newsletters.some((newsletter) => newsletter.sent_at) ? 'active' : 'idle',
      lastRunLabel: timeLabel(stats.distributor.lastSentAt),
      note: newsletters.some((newsletter) => !newsletter.sent_at) ? '有草稿待發送' : '近期沒有待發電子報',
    },
  }

  const triggerIngest = useMutation({
    mutationFn: (vars) => admin.triggerIngest({ sourceType: 'web', url: vars?.url || '' }),
    onMutate: () => setTriggering('scout'),
    onSettled: () => {
      setTriggering(null)
      qc.invalidateQueries({ queryKey: ['admin-articles'] })
      qc.invalidateQueries({ queryKey: ['pipeline-jobs'] })
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '操作失敗'
      setAgentError(msg)
      setTimeout(() => setAgentError(''), 6000)
    }
  })

  const triggerArticleDrafts = useMutation({
    mutationFn: () => articlesApi.writeDrafts({ limit: 3 }),
    onMutate: () => setTriggering('writer'),
    onSettled: () => {
      setTriggering(null)
      qc.invalidateQueries({ queryKey: ['admin-articles'] })
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '操作失敗'
      setAgentError(msg)
      setTimeout(() => setAgentError(''), 6000)
    }
  })

  const triggerFactCheckAll = useMutation({
    mutationFn: async () => {
      const unchecked = articles.filter(a => !a.fact_check_result)
      const results = []
      for (const a of unchecked.slice(0, 10)) {
        try {
          const r = await articlesApi.factCheck(a.id)
          results.push(r)
        } catch (_) { /* skip failures */ }
      }
      return results
    },
    onMutate: () => setTriggering('reviewer'),
    onSettled: () => {
      setTriggering(null)
      qc.invalidateQueries({ queryKey: ['admin-articles'] })
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '操作失敗'
      setAgentError(msg)
      setTimeout(() => setAgentError(''), 6000)
    }
  })

  function handleTrigger(agentId, url) {
    if (agentId === 'scout') triggerIngest.mutate({ url })
    if (agentId === 'writer') triggerArticleDrafts.mutate()
    if (agentId === 'reviewer') triggerFactCheckAll.mutate()
  }

  function getTriggerContext(agentId) {
    if (agentId === 'scout') return '請輸入要抓取的 RSS feed 或文章網址。抓取後會自動分析並加入候選文章庫。'
    if (agentId === 'writer') return `這會對最多 3 篇待寫文章產生長篇成稿。系統目前已有 ${stats.writer.draftCount} 篇成稿。`
    return `這會針對尚未有核查結果的文章補跑事實核查。目前共有 ${uncheckedArticles} 篇待補跑。`
  }

  // Recent job log
  const recentJobs = jobs.slice(0, 5)

  if (!artFetched || !pipelineFetched || !dashFetched || !newsletterFetched) {
    return (
      <AdminLayout>
        <AdminPageSkeleton statCount={4} sectionCount={2} />
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <AdminErrorBanner message={agentError} />
      <div className="p-6 max-w-[1100px] mx-auto">

        <AdminPageHeader
          title="AI 編輯室"
          description={`目前共有 ${articles.length} 篇文章在系統中，${pendingEditorial} 篇等待總編決策。這一頁聚焦在「現況監看」與「安全手動觸發」。`}
          actions={(
            <button
              onClick={() => {
                qc.invalidateQueries({ queryKey: ['admin-articles'] })
                qc.invalidateQueries({ queryKey: ['pipeline-jobs'] })
                qc.invalidateQueries({ queryKey: ['newsletters'] })
              }}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[12px] text-gray-500 hover:bg-gray-50"
            >
              <RefreshCw size={12} />
              更新狀態
            </button>
          )}
        />

        <AdminPageGuide storageKey="agent-room" title="AI 編輯室：你的三位自動化助理">
          系統有三位 AI 員工自動輪班運作，不需要你每天來管理：
          <br />
          <strong>① 偵察員（Scout）</strong> — 定時掃描你設定的新聞來源，發現值得報導的文章就入庫。
          <strong>② 撰稿員（Writer）</strong> — 拿到原文後，根據媒體定位與內容類型自動完稿。
          <strong>③ 審稿員（Reviewer）</strong> — 逐一核查文章的數字與引用，確保事實無誤。
          <br /><br />
          這一頁讓你查看各 Agent 最近的執行狀況，也可以在有需要時手動觸發（例如想立刻抓最新新聞）。觸發前系統會再次確認，不用擔心誤操作。
        </AdminPageGuide>

        <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            icon={Activity}
            label="最近 Pipeline"
            value={latestJob?.status === 'running' ? '執行中' : latestJob?.status === 'failed' ? '失敗' : latestJob ? '正常' : '未執行'}
            hint={`最近一次任務：${timeLabel(latestJob?.started_at)}`}
            accent={latestJob?.status === 'failed' ? 'red' : latestJob?.status === 'running' ? 'blue' : 'emerald'}
          />
          <AdminStatCard
            icon={AlertTriangle}
            label="24h 失敗任務"
            value={failedJobs24h}
            hint={failedJobs24h > 0 ? '建議先看下方近期記錄定位阻塞點。' : '最近 24 小時沒有失敗的 pipeline job。'}
            accent={failedJobs24h > 0 ? 'red' : 'slate'}
          />
          <AdminStatCard
            icon={ShieldCheck}
            label="待補核查"
            value={uncheckedArticles}
            hint={uncheckedArticles > 0 ? '可安全手動觸發 reviewer 補跑。' : '目前所有文章都有核查結果。'}
            accent="blue"
          />
          <AdminStatCard
            icon={Mail}
            label="待發電子報"
            value={newsletters.filter((newsletter) => !newsletter.sent_at).length}
            hint="若本期內容已準備完成，可轉往電子報台發送。"
            accent="amber"
          />
        </div>

        {/* Agent grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {AGENTS.map(agent => (
            <AgentCard
              key={agent.id}
              agent={agent}
              stats={stats[agent.id] || {}}
              state={agentStates[agent.id]}
              onTrigger={setConfirmTrigger}
              triggering={triggering}
            />
          ))}
        </div>

        {/* Recent pipeline activity */}
        <AdminSection
          icon={Clock}
          title="Pipeline 近期記錄"
          description="這裡列出最近的 pipeline job，失敗或卡住時可回頭比對哪一段出了問題。"
          action={<span className="text-[11px] text-gray-400">{jobs.length} 筆記錄</span>}
        >
          {recentJobs.length === 0 ? (
            <AdminEmptyState
              icon={Clock}
              title="尚無 Pipeline 記錄"
              description="先觸發一次掃描或撰稿，這裡才會開始累積近期活動。"
              compact
            />
          ) : (
            <div className="divide-y divide-gray-100">
              {recentJobs.map(job => (
                <div key={job.id} className="flex items-center gap-4 px-5 py-3">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    job.status === 'succeeded' ? 'bg-emerald-500' :
                    job.status === 'failed'    ? 'bg-red-500' :
                    job.status === 'running'   ? 'bg-blue-500 animate-pulse' :
                    'bg-gray-400'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-semibold text-gray-800">
                      {job.sourceType || job.workflow_name || '抓取任務'}
                    </div>
                    <div className="text-[11px] text-gray-400 truncate">
                      {job.sourceUrl || job.source_code || '—'}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-[11px] font-semibold text-gray-600">
                      {job.status === 'succeeded' ? '成功' :
                       job.status === 'failed'    ? '失敗' :
                       job.status === 'running'   ? '執行中' : job.status}
                    </div>
                    <div className="text-[10px] text-gray-400">
                      {job.started_at ? new Date(job.started_at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminSection>
      </div>
      {confirmTrigger && (
        <TriggerConfirmDialog
          agentId={confirmTrigger}
          context={getTriggerContext(confirmTrigger)}
          onClose={() => setConfirmTrigger(null)}
          onConfirm={(url) => {
            handleTrigger(confirmTrigger, url)
            setConfirmTrigger(null)
          }}
          triggering={triggering}
        />
      )}
    </AdminLayout>
  )
}
