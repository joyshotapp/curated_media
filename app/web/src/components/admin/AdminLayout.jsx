'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Inbox, Layers, Bot, Send, BarChart2, Settings2,
  ChevronLeft, Menu, ExternalLink, BookOpen, Users, Target, DollarSign, LogOut
} from 'lucide-react'

const NAV_SECTIONS = [
  {
    label: '編輯台',
    items: [
      { path: '/admin',          label: '收件匣',     icon: Inbox,    end: true, badge: 'inbox' },
      { path: '/admin/agenda',   label: '選題局',     icon: Target },
      { path: '/admin/pipeline', label: '流水線',     icon: Layers },
      { path: '/admin/agents',   label: 'AI 編輯室',  icon: Bot },
    ]
  },
  {
    label: '出版',
    items: [
      { path: '/admin/newsletter-desk', label: '電子報台', icon: Send },
    ]
  },
  {
    label: '洞察',
    items: [
      { path: '/admin/analytics', label: '數據室',  icon: BarChart2 },
      { path: '/admin/costs',     label: '營運成本', icon: DollarSign },
      { path: '/admin/articles',  label: '文章庫',  icon: BookOpen },
      { path: '/admin/readers',   label: '讀者管理', icon: Users },
    ]
  },
  {
    label: '系統',
    items: [
      { path: '/admin/settings', label: '媒體設定', icon: Settings2 },
    ]
  },
]

// Badge counts passed as context from parent (simple prop-down for now)
export default function AdminLayout({ children, pendingCount = 0 }) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="min-h-screen flex bg-[#F4F5F7] font-sans">
      {/* ── Sidebar ── */}
      <aside className={`${collapsed ? 'w-[52px]' : 'w-[200px]'} flex-shrink-0 bg-[#0D1B2A] text-white flex flex-col transition-all duration-200 relative`}>

        {/* Logo */}
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-4'} py-[14px] border-b border-white/[0.08]`}>
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="w-[28px] h-[28px] bg-[#E85D04] flex items-center justify-center font-black text-[10px] tracking-tight">CM</div>
              <div>
                <div className="font-black text-[11px] tracking-widest uppercase text-white">Editorial</div>
                <div className="text-[9px] text-white/40 tracking-wide">Command Center</div>
              </div>
            </div>
          )}
          <button onClick={() => setCollapsed(c => !c)} className="text-white/40 hover:text-white p-1 transition-colors">
            {collapsed ? <Menu size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 overflow-y-auto">
          {NAV_SECTIONS.map(section => (
            <div key={section.label} className="mb-1">
              {!collapsed && (
                <div className="px-4 py-1.5 text-[9px] font-bold tracking-[0.15em] uppercase text-white/25">
                  {section.label}
                </div>
              )}
              {section.items.map(item => {
                const active = item.end
                  ? pathname === item.path
                  : pathname.startsWith(item.path)
                const Icon = item.icon
                const hasBadge = item.badge === 'inbox' && pendingCount > 0
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    title={collapsed ? item.label : undefined}
                    className={`flex items-center gap-2.5 mx-2 px-2.5 py-2 rounded text-[12.5px] transition-all duration-150 ${
                      active
                        ? 'bg-[#E85D04] text-white font-semibold'
                        : 'text-white/55 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      <Icon size={14} />
                      {hasBadge && !active && (
                        <span className="absolute -top-1 -right-1 w-[6px] h-[6px] bg-red-500 rounded-full" />
                      )}
                    </div>
                    {!collapsed && (
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <span className="truncate">{item.label}</span>
                        {hasBadge && (
                          <span className="ml-auto text-[9px] bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center font-bold flex-shrink-0">
                            {pendingCount > 9 ? '9+' : pendingCount}
                          </span>
                        )}
                      </div>
                    )}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-white/[0.08] p-2 space-y-0.5">
          <Link
            href="/"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded text-[11px] text-white/30 hover:text-white/70 hover:bg-white/[0.05] transition-colors"
            title={collapsed ? '返回網站' : undefined}
          >
            <ExternalLink size={12} className="flex-shrink-0" />
            {!collapsed && <span>返回讀者端</span>}
          </Link>
          <button
            onClick={async () => {
              await fetch('/api/admin/auth', { method: 'DELETE' })
              window.location.href = '/admin/login'
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-[11px] text-white/30 hover:text-red-400 hover:bg-white/[0.05] transition-colors"
            title={collapsed ? '登出' : undefined}
          >
            <LogOut size={12} className="flex-shrink-0" />
            {!collapsed && <span>登出</span>}
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex-1 overflow-auto min-h-screen">
        {children}
      </main>
    </div>
  )
}
