'use client'

/**
 * AdminCosts.jsx — 營運成本儀表板
 *
 * 顯示 LLM API 使用量與成本：
 * - 今日 / 本週 / 本月 / 月估算
 * - 按模型分攤
 * - 按工作任務分攤
 * - 每日成本趨勢
 * - 詳細 call log
 * - 各模型定價表
 */
import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import AdminLayout from '@/components/admin/AdminLayout'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'
import {
  AdminPageHeader,
  AdminPageGuide,
  AdminStatCard,
  AdminSection,
  AdminEmptyState,
} from '@/components/admin/AdminUI'
import { admin } from '@/api/client'
import {
  DollarSign, Zap, Activity, TrendingUp, BarChart2,
  Clock, ChevronDown, ChevronUp, Info, RefreshCw, Cpu
} from 'lucide-react'

// ── Formatting helpers ────────────────────────────────────────────────────────

function usd(val, decimals = 4) {
  if (!val || val < 0.00001) return '$0.00'
  if (val < 0.01) return `$${val.toFixed(decimals)}`
  return `$${val.toFixed(decimals < 4 ? decimals : 2)}`
}

function twd(val) {
  // 1 USD ≈ 32 TWD
  return `NT$${(val * 32).toFixed(2)}`
}

function fmtTokens(n) {
  if (!n) return '0'
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

function fmtDate(iso) {
  return new Date(iso).toLocaleString('zh-TW', {
    month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

// ── Provider badge ────────────────────────────────────────────────────────────

function ProviderBadge({ provider }) {
  if (provider === 'google') return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
      Google
    </span>
  )
  if (provider === 'deepseek') return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-50 text-violet-700">
      DeepSeek
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
      OpenAI
    </span>
  )
}

// ── KPI card ──────────────────────────────────────────────────────────────────

function CostCard({ label, usdVal, sub, color = '#E85D04', icon: Icon }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
          <Icon size={16} style={{ color }} />
        </div>
      </div>
      <div className="text-[22px] font-black text-gray-900">{usd(usdVal, 4)}</div>
      <div className="text-[11px] text-gray-500 mt-0.5">{twd(usdVal || 0)}</div>
      <div className="text-[12px] font-semibold text-gray-700 mt-1">{label}</div>
      {sub && <div className="text-[11px] text-gray-400 mt-0.5">{sub}</div>}
    </div>
  )
}

// ── Horizontal bar chart ──────────────────────────────────────────────────────

function HBar({ label, value, maxValue, color, sub }) {
  const pct = maxValue > 0 ? Math.min(100, (value / maxValue) * 100) : 0
  return (
    <div className="flex items-center gap-3">
      <div className="w-28 text-[12px] text-gray-700 truncate flex-shrink-0">{label}</div>
      <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <div className="text-right flex-shrink-0">
        <div className="text-[12px] font-semibold text-gray-800">{usd(value, 5)}</div>
        {sub && <div className="text-[10px] text-gray-400">{sub}</div>}
      </div>
    </div>
  )
}

// ── Daily bar chart ───────────────────────────────────────────────────────────

function DailyChart({ data }) {
  if (!data || data.length === 0) return (
    <div className="py-8 text-center text-[13px] text-gray-400">尚無每日資料</div>
  )

  const maxCost = Math.max(...data.map(d => d.cost_usd), 0.000001)

  return (
    <div className="space-y-1.5">
      {data.map(day => {
        const pct = Math.min(100, (day.cost_usd / maxCost) * 100)
        const dateLabel = new Date(day.date).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' })
        return (
          <div key={day.date} className="flex items-center gap-3">
            <div className="w-10 text-[11px] text-gray-500 flex-shrink-0">{dateLabel}</div>
            <div className="flex-1 h-5 bg-gray-100 rounded flex items-center overflow-hidden">
              <div
                className="h-full rounded bg-gradient-to-r from-[#E85D04] to-orange-400 flex items-center justify-end pr-1.5 transition-all"
                style={{ width: `${Math.max(pct, 2)}%` }}
              >
                {pct > 20 && (
                  <span className="text-[9px] text-white font-bold">{usd(day.cost_usd, 4)}</span>
                )}
              </div>
            </div>
            <div className="w-20 text-right flex-shrink-0">
              <div className="text-[11px] font-semibold text-gray-700">{usd(day.cost_usd, 4)}</div>
              <div className="text-[10px] text-gray-400">{day.calls} 次呼叫</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Pricing reference table ───────────────────────────────────────────────────

function PricingTable({ priceTable }) {
  const [expanded, setExpanded] = useState(false)
  const entries = Object.entries(priceTable || {})

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-5 py-4 text-left"
      >
        <div className="flex items-center gap-2">
          <Info size={14} className="text-gray-400" />
          <span className="font-bold text-[14px] text-gray-900">模型定價參考表</span>
          <span className="text-[11px] text-gray-400">per 1M tokens · USD</span>
        </div>
        {expanded ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
      </button>
      {expanded && (
        <div className="border-t border-gray-100 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">模型</th>
                <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">供應商</th>
                <th className="text-right px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">輸入價</th>
                <th className="text-right px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">輸出價</th>
                <th className="text-right px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">適用任務</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {entries.map(([model, price]) => {
                const isActive = [
                  'gpt-5-mini', 'gpt-5-nano',
                  'gemini-2.5-flash-lite', 'gemini-2.5-flash',
                  'deepseek-v4-pro'
                ].includes(model)
                const taskMap = {
                  'gemini-2.5-flash-lite': '主題提取',
                  'gpt-5-mini':            '評分/電子報/撰稿',
                  'gpt-5-nano':            '提案結構',
                  'gemini-2.5-flash':      '事實核查',
                  'deepseek-v4-flash':     '（備用）編輯品質審查',
                  'deepseek-v4-pro':       '編輯品質審查 ★ 75折至5/5',
                }
                const provider = model.startsWith('gemini') ? 'google'
                  : model.startsWith('deepseek') ? 'deepseek'
                  : 'openai'
                return (
                  <tr key={model} className={isActive ? 'bg-orange-50/30' : ''}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-mono text-gray-800">{model}</span>
                        {isActive && <span className="text-[9px] bg-[#E85D04] text-white px-1 py-0.5 rounded font-bold">使用中</span>}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <ProviderBadge provider={provider} />
                    </td>
                    <td className="px-4 py-2.5 text-right text-[12px] font-mono text-gray-700">${price.input.toFixed(3)}</td>
                    <td className="px-4 py-2.5 text-right text-[12px] font-mono text-gray-700">${price.output.toFixed(3)}</td>
                    <td className="px-4 py-2.5 text-right text-[11px] text-gray-500">{taskMap[model] || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Call log table ────────────────────────────────────────────────────────────

function CallLogTable({ items }) {
  const [showAll, setShowAll] = useState(false)
  const display = showAll ? items : items.slice(0, 15)

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">時間</th>
              <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">任務</th>
              <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500 hidden md:table-cell">模型</th>
              <th className="text-right px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">輸入</th>
              <th className="text-right px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">輸出</th>
              <th className="text-right px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">成本</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {display.map(item => (
              <tr key={item.id} className="hover:bg-gray-50/50">
                <td className="px-4 py-2.5 text-[11px] text-gray-500">{fmtDate(item.created_at)}</td>
                <td className="px-4 py-2.5">
                  <span className="text-[11.5px] font-semibold text-gray-700">{item.task_label}</span>
                </td>
                <td className="px-4 py-2.5 hidden md:table-cell">
                  <div className="flex items-center gap-1.5">
                    <ProviderBadge provider={item.provider} />
                    <span className="text-[11px] font-mono text-gray-500 truncate max-w-[120px]">{item.model}</span>
                  </div>
                </td>
                <td className="px-4 py-2.5 text-right text-[11px] text-gray-600 font-mono">{fmtTokens(item.prompt_tokens)}</td>
                <td className="px-4 py-2.5 text-right text-[11px] text-gray-600 font-mono">{fmtTokens(item.completion_tokens)}</td>
                <td className="px-4 py-2.5 text-right">
                  <span className="text-[12px] font-bold text-gray-800">{usd(item.cost_usd, 5)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {items.length > 15 && !showAll && (
        <button
          onClick={() => setShowAll(true)}
          className="w-full py-3 text-[12px] text-gray-500 hover:text-gray-700 border-t border-gray-100"
        >
          顯示全部 {items.length} 筆記錄
        </button>
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AdminCosts() {
  const { data: costs, isLoading, refetch, isFetched: costsFetched } = useQuery({
    queryKey: ['admin-costs'],
    queryFn: () => admin.getCosts(),
    refetchInterval: 60000,
  })

  const { data: logData, isFetched: logFetched } = useQuery({
    queryKey: ['admin-cost-log'],
    queryFn: () => admin.getCostLog(100),
  })

  const callLog = logData?.items || []

  if (!costsFetched || !logFetched || isLoading) return (
    <AdminLayout>
      <AdminPageSkeleton statCount={4} sectionCount={3} />
    </AdminLayout>
  )

  const {
    total_cost_usd = 0,
    today_cost_usd = 0,
    week_cost_usd = 0,
    month_cost_usd = 0,
    monthly_projection = 0,
    daily_avg_usd = 0,
    total_tokens = 0,
    total_calls = 0,
    by_model = {},
    by_task = {},
    by_provider = {},
    daily_breakdown = [],
    price_table = {},
  } = costs || {}

  const maxModelCost = Math.max(...Object.values(by_model).map(m => m.cost_usd), 0.000001)
  const maxTaskCost  = Math.max(...Object.values(by_task).map(t => t.cost_usd), 0.000001)

  const openaiCost    = by_provider?.openai?.cost_usd    || 0
  const googleCost    = by_provider?.google?.cost_usd    || 0
  const deepseekCost  = by_provider?.deepseek?.cost_usd  || 0

  // Cost per article estimate
  const articleCostHint = total_calls > 0 && total_cost_usd > 0
    ? usd(total_cost_usd / Math.max(1, total_calls / 2.5), 4)
    : '—'
  const topModelEntry = Object.entries(by_model).sort((a, b) => b[1].cost_usd - a[1].cost_usd)[0]
  const topTaskEntry = Object.entries(by_task).sort((a, b) => b[1].cost_usd - a[1].cost_usd)[0]
  const topDayEntry = [...daily_breakdown].sort((a, b) => b.cost_usd - a.cost_usd)[0]

  return (
    <AdminLayout>
      <div className="p-6 max-w-[1100px] mx-auto">

        <AdminPageHeader
          title="營運成本"
          description={`這裡把 AI 成本翻成決策語境。累計 ${total_calls} 次呼叫、${fmtTokens(total_tokens)} tokens，重點是知道預算花在哪個模型、哪個任務，以及是否值得。`}
          actions={(
            <button
              onClick={() => refetch()}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[12px] text-gray-500 hover:bg-gray-50"
            >
              <RefreshCw size={12} />
              更新
            </button>
          )}
        />

        <AdminPageGuide storageKey="costs" title="營運成本：掌握 AI 帳單，不讓預算失控">
          每次 AI 撰稿、事實核查、編輯品質審查、生成電子報，都會消耗 API 費用。目前系統使用三個供應商：<strong>OpenAI</strong>（撰稿/評分）、<strong>Google Gemini</strong>（事實核查/主題提取）、<strong>DeepSeek</strong>（編輯品質審查）。
          <br /><br />
          <strong>現在的模型配置：</strong>編輯品質審查使用 DeepSeek V4 Pro（Thinking Mode），享有 75 折優惠至 2026/05/05，每篇審查約 NT$0.1。5/5 後建議切換回 V4 Flash 節省成本，設定方式請洽技術人員調整 .env.local。
          <br /><br />
          <strong>看圖重點：</strong>「任務成本分攤」告訴你哪個環節最貴。這一頁純粹瀏覽，無需設定。
        </AdminPageGuide>

        {/* KPI row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <CostCard label="今日花費" usdVal={today_cost_usd} color="#E85D04" icon={DollarSign} />
          <CostCard label="本週花費" usdVal={week_cost_usd} color="#8B5CF6" icon={TrendingUp} />
          <CostCard label="本月花費" usdVal={month_cost_usd} color="#3B82F6" icon={BarChart2} />
          <CostCard
            label="月估算費用"
            usdVal={monthly_projection}
            sub={`日均 ${usd(daily_avg_usd, 4)}`}
            color="#10B981"
            icon={Activity}
          />
        </div>

        <div className="mb-6 grid gap-4 md:grid-cols-3">
          <AdminStatCard
            icon={Cpu}
            label="最高成本模型"
            value={topModelEntry ? topModelEntry[0] : '—'}
            hint={topModelEntry ? `累計 ${usd(topModelEntry[1].cost_usd, 4)}，${fmtTokens(topModelEntry[1].tokens)} tokens。` : '尚無模型成本資料。'}
            accent="blue"
          />
          <AdminStatCard
            icon={Zap}
            label="最高成本任務"
            value={topTaskEntry ? topTaskEntry[1].label : '—'}
            hint={topTaskEntry ? `累計 ${usd(topTaskEntry[1].cost_usd, 4)}，${topTaskEntry[1].calls} 次呼叫。` : '尚無任務成本資料。'}
            accent="orange"
          />
          <AdminStatCard
            icon={Clock}
            label="單日峰值"
            value={topDayEntry ? new Date(topDayEntry.date).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' }) : '—'}
            hint={topDayEntry ? `當日花費 ${usd(topDayEntry.cost_usd, 4)}，共 ${topDayEntry.calls} 次呼叫。` : '尚無每日成本資料。'}
            accent="emerald"
          />
        </div>

        {/* Provider split + per-article cost */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-gray-400 mb-3">供應商分攤</h3>
            <div className="space-y-3">
              <HBar label="OpenAI"    value={openaiCost}   maxValue={total_cost_usd || 0.001} color="#10B981" sub={`${by_provider?.openai?.calls    || 0} 次`} />
              <HBar label="Google"    value={googleCost}   maxValue={total_cost_usd || 0.001} color="#3B82F6" sub={`${by_provider?.google?.calls    || 0} 次`} />
              <HBar label="DeepSeek"  value={deepseekCost} maxValue={total_cost_usd || 0.001} color="#7C3AED" sub={`${by_provider?.deepseek?.calls  || 0} 次`} />
            </div>
          </div>
          <div className="md:col-span-2 bg-white border border-gray-200 rounded-xl p-4">
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-gray-400 mb-3">效益參考</h3>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: '總花費（累積）', value: usd(total_cost_usd, 4), sub: twd(total_cost_usd) },
                { label: '每篇文章估算成本', value: articleCostHint, sub: '含提取+評分' },
                { label: '每份電子報估算成本', value: total_calls > 0 ? usd(total_cost_usd / Math.max(1, (total_calls / 8)), 3) : '—', sub: '含撰寫+審查' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className="text-[18px] font-black text-gray-900">{s.value}</div>
                  <div className="text-[11px] text-gray-500 mt-0.5">{s.label}</div>
                  <div className="text-[10px] text-gray-400">{s.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* By model */}
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <h3 className="font-bold text-[14px] text-gray-900 mb-4 flex items-center gap-2">
              <Cpu size={14} className="text-[#E85D04]" />
              模型成本分攤
            </h3>
            {Object.keys(by_model).length === 0 ? (
              <div className="py-6 text-center text-[13px] text-gray-400">尚無資料</div>
            ) : (
              <div className="space-y-3">
                {Object.entries(by_model)
                  .sort((a, b) => b[1].cost_usd - a[1].cost_usd)
                  .map(([model, data]) => (
                    <HBar
                      key={model}
                      label={model.length > 16 ? model.slice(0, 14) + '…' : model}
                      value={data.cost_usd}
                      maxValue={maxModelCost}
                      color={
                        model.startsWith('gemini')   ? '#3B82F6' :
                        model.startsWith('deepseek') ? '#7C3AED' :
                        '#10B981'
                      }
                      sub={`${fmtTokens(data.tokens)} tokens`}
                    />
                  ))}
              </div>
            )}
          </div>

          {/* By task */}
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <h3 className="font-bold text-[14px] text-gray-900 mb-4 flex items-center gap-2">
              <Zap size={14} className="text-[#E85D04]" />
              任務成本分攤
            </h3>
            {Object.keys(by_task).length === 0 ? (
              <div className="py-6 text-center text-[13px] text-gray-400">尚無資料</div>
            ) : (
              <div className="space-y-3">
                {Object.entries(by_task)
                  .sort((a, b) => b[1].cost_usd - a[1].cost_usd)
                  .map(([task, data]) => (
                    <HBar
                      key={task}
                      label={data.label}
                      value={data.cost_usd}
                      maxValue={maxTaskCost}
                      color="#E85D04"
                      sub={`${data.calls} 次呼叫`}
                    />
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Daily trend */}
        <AdminSection
          icon={TrendingUp}
          title="每日成本趨勢（近 14 天）"
          description="若某一天突然拉高，通常代表當天做了大批量重寫、核查或補跑任務。"
          className="mb-6"
        >
          <DailyChart data={daily_breakdown} />
        </AdminSection>

        {/* Call log */}
        <AdminSection
          icon={Clock}
          title="詳細呼叫記錄"
          description="當你懷疑某個流程花費不合理時，可從這裡往回追到模型、任務與 token 使用量。"
          action={<span className="text-[11px] text-gray-400">{callLog.length} 筆（最新優先）</span>}
          className="mb-6"
        >
          {callLog.length === 0 ? (
            <AdminEmptyState
              icon={Clock}
              title="尚無 LLM 呼叫記錄"
              description="目前可能仍是 mock 模式，或尚未觸發足夠多的 AI 工作流。"
              compact
            />
          ) : (
            <CallLogTable items={callLog} />
          )}
        </AdminSection>

        {/* Pricing reference */}
        <PricingTable priceTable={price_table} />

        {/* Disclaimer */}
        <div className="mt-4 text-center text-[11px] text-gray-400">
          成本以 API 回傳的 token 數量精確計算。Mock 模式下顯示模擬歷史資料以供示範。
          匯率以 1 USD = 32 TWD 估算。
        </div>
      </div>
    </AdminLayout>
  )
}
