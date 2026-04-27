'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, AlertCircle, Info, ChevronUp, ChevronDown } from 'lucide-react'

/**
 * AdminPageGuide — 頁面頂端的白話說明區塊
 * 設計給沒有技術背景的總編輯快速理解每頁用途與操作邏輯。
 * 支援折疊，點標題列可收合，狀態存在 sessionStorage。
 */
export function AdminPageGuide({ icon: Icon, title = '這一頁在做什麼？', steps, children, storageKey }) {
  const key = storageKey ? `admin-guide-collapsed-${storageKey}` : null
  const [collapsed, setCollapsed] = useState(() => {
    if (!key || typeof window === 'undefined') return false
    try { return sessionStorage.getItem(key) === '1' } catch { return false }
  })

  function toggle() {
    const next = !collapsed
    setCollapsed(next)
    if (key) { try { sessionStorage.setItem(key, next ? '1' : '0') } catch {} }
  }

  return (
    <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 overflow-hidden">
      {/* 標題列（可點擊折疊） */}
      <button
        type="button"
        onClick={toggle}
        className="flex w-full items-center gap-2.5 px-5 py-3 text-left hover:bg-blue-100/60 transition-colors"
      >
        <span className="flex-shrink-0 text-blue-500">
          {Icon ? <Icon size={15} /> : <Info size={15} />}
        </span>
        <span className="flex-1 text-[13px] font-bold text-blue-800">{title}</span>
        <span className="flex-shrink-0 text-blue-400">
          {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </span>
      </button>

      {/* 可折疊內容 */}
      {!collapsed && (
        <div className="border-t border-blue-100 px-5 py-3.5">
          {children && (
            <div className="text-[12.5px] leading-relaxed text-blue-700">{children}</div>
          )}
          {steps && steps.length > 0 && (
            <ol className="mt-2.5 space-y-1.5">
              {steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-[12px] text-blue-700">
                  <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-blue-200 text-[10px] font-bold text-blue-700">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  )
}

export function AdminPageHeader({ title, description, meta, actions, children }) {
  return (
    <div className="mb-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-black text-gray-900">{title}</h1>
            {meta}
          </div>
          {description && (
            <p className="mt-1.5 text-[13px] leading-relaxed text-gray-500">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  )
}

export function AdminStatCard({
  icon: Icon,
  label,
  value,
  hint,
  accent = 'orange',
  action,
}) {
  const accentClasses = {
    orange: 'text-[#E85D04] bg-orange-50 border-orange-100',
    blue: 'text-blue-600 bg-blue-50 border-blue-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    violet: 'text-violet-600 bg-violet-50 border-violet-100',
    amber: 'text-amber-600 bg-amber-50 border-amber-100',
    red: 'text-red-600 bg-red-50 border-red-100',
    slate: 'text-slate-600 bg-slate-100 border-slate-200',
  }
  const accentClass = accentClasses[accent] || accentClasses.orange

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${accentClass}`}>
          {Icon ? <Icon size={16} /> : null}
        </div>
        <div className="text-right">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{label}</div>
          <div className="text-[24px] font-black leading-none text-gray-900">{value}</div>
        </div>
      </div>
      {hint ? <div className="text-[11px] leading-relaxed text-gray-500">{hint}</div> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  )
}

export function AdminSection({ icon: Icon, title, description, action, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-gray-200 bg-white ${className}`}>
      <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {Icon ? <Icon size={15} className="text-[#E85D04]" /> : null}
            <h3 className="text-[14px] font-bold text-gray-900">{title}</h3>
          </div>
          {description ? (
            <p className="mt-1.5 text-[12px] leading-relaxed text-gray-500">{description}</p>
          ) : null}
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  )
}

export function AdminEmptyState({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  compact = false,
}) {
  return (
    <div className={`rounded-2xl border-2 border-dashed border-gray-200 bg-white text-center ${compact ? 'px-5 py-10' : 'px-6 py-14'}`}>
      {Icon ? (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-50 text-gray-300">
          <Icon size={22} />
        </div>
      ) : null}
      <div className="text-[15px] font-semibold text-gray-700">{title}</div>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-gray-400">{description}</p>
      ) : null}
      {(primaryAction || secondaryAction) ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {primaryAction}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  )
}

export function AdminErrorBanner({ message, title = '操作失敗' }) {
  if (!message) return null
  return (
    <div className="fixed right-4 top-4 z-50 flex max-w-sm items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-lg">
      <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
      <div>
        <div className="font-semibold">{title}</div>
        <div>{message}</div>
      </div>
    </div>
  )
}

export function AdminLinkButton({ href, children, tone = 'default' }) {
  const className = tone === 'primary'
    ? 'bg-[#E85D04] text-white hover:bg-[#d44f00]'
    : tone === 'soft'
      ? 'border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
      : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'

  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold transition-colors ${className}`}
    >
      {children}
      <ArrowRight size={12} />
    </Link>
  )
}
