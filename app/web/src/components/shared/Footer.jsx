'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { DEFAULT_TOPICS } from '@/utils/topicColors'

export default function Footer() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubscribe = (e) => {
    e.preventDefault()
    if (email) {
      setSubmitted(true)
    }
  }

  return (
    <footer className="bg-[#0f1f35] text-white relative overflow-hidden">
      <div className="grid-bg absolute inset-0 opacity-30" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16">
        {/* Top: CTA */}
        <div className="border-b border-white/10 pb-12 mb-12">
          <div className="max-w-2xl">
            <div className="text-xs tracking-wide text-blue-300 uppercase mb-2">SUBSCRIBE TO THE NEWSLETTER</div>
            <h3 className="text-3xl font-black tracking-tight mb-4">
              每週精選深度報導<span className="text-[#E85D04]">。</span>
            </h3>
            <p className="text-blue-200 text-sm mb-6 leading-relaxed">
              加入超過 10,000 位讀者的行列，每週一收到 Curated Media 策展精選電子報。
            </p>
            {!submitted ? (
              <form onSubmit={handleSubscribe} className="flex gap-2 max-w-md">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="flex-1 bg-white/10 border border-white/20 px-4 py-3 text-white placeholder-blue-300 text-sm focus:outline-none focus:border-[#E85D04]"
                  required
                />
                <button
                  type="submit"
                  className="bg-[#E85D04] text-white px-6 py-3 text-sm font-bold tracking-editorial uppercase hover:bg-orange-500 transition-colors whitespace-nowrap"
                >
                  訂閱
                </button>
              </form>
            ) : (
              <div className="text-[#E85D04] font-bold text-sm tracking-editorial uppercase">
                ✓ 感謝訂閱！請確認收件箱中的驗證信。
              </div>
            )}
          </div>
        </div>

        {/* Three column links */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-12">
          <div>
            <div className="text-xs tracking-wide text-blue-400 uppercase mb-4">主題分類</div>
            <ul className="space-y-2 text-sm text-blue-200">
              {DEFAULT_TOPICS.map(t => (
                <li key={t}>
                  <Link href={`/?topic=${t}`} className="hover:text-white transition-colors">{t}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-xs tracking-wide text-blue-400 uppercase mb-4">關於我們</div>
            <ul className="space-y-2 text-sm text-blue-200">
              <li><Link href="/about" className="hover:text-white transition-colors">關於 Curated Media</Link></li>
              <li><Link href="/profile" className="hover:text-white transition-colors">個人設定</Link></li>
              <li><Link href="/newsletters" className="hover:text-white transition-colors">電子報紀錄</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-xs tracking-wide text-blue-400 uppercase mb-4">法律</div>
            <ul className="space-y-2 text-sm text-blue-200">
              <li><a href="#" className="hover:text-white transition-colors">隱私政策</a></li>
              <li><a href="#" className="hover:text-white transition-colors">服務條款</a></li>
            </ul>
          </div>
          <div>
            <div className="text-xs tracking-wide text-blue-400 uppercase mb-4">即時狀態</div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 bg-[#E85D04] rounded-full animate-pulse" />
              <span className="text-xs text-blue-200">持續更新中</span>
            </div>
            <div suppressHydrationWarning className="text-xs text-blue-400 mt-2">
              {new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="font-black text-lg tracking-wide">
            CURATED<span className="text-[#E85D04]">.</span>MEDIA
          </div>
          <div suppressHydrationWarning className="text-xs text-blue-400 text-right space-y-1">
            <div>© {new Date().getFullYear()} Curated Media. All rights reserved.</div>
            <div className="text-blue-500">本站文章為 AI 輔助改寫摘要，版權屬原始媒體所有。本站圖片由 AI 生成。</div>
          </div>
        </div>
      </div>
    </footer>
  )
}
