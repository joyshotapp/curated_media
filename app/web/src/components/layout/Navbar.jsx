'use client'

import React, { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search, Menu, X } from 'lucide-react'
import { TOPICS } from '@/utils/topicColors'

function NavbarFallback() {
  const today = new Date().toLocaleDateString('zh-TW', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
  })

  return (
    <header className="sticky top-0 z-40 w-full">
      <div className="bg-[#1B3A5C] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between">
          <span suppressHydrationWarning className="text-xs tracking-editorial text-blue-200 hidden sm:block">{today}</span>
          <div className="flex items-center gap-4 ml-auto sm:ml-0">
            <Link href="/profile" className="sm:block hidden text-xs text-blue-200 tracking-editorial uppercase">
              個人設定
            </Link>
            <Link href="/newsletters" className="sm:block hidden text-xs text-blue-200 tracking-editorial uppercase">
              電子報紀錄
            </Link>
            <Link href="/admin" className="sm:inline hidden text-xs text-blue-200 tracking-editorial uppercase">
              後台
            </Link>
            <Link href="/subscribe" className="text-xs bg-[#E85D04] text-white px-3 py-1 font-bold tracking-editorial uppercase">
              訂閱電子報
            </Link>
          </div>
        </div>
      </div>
      <div className="bg-white border-b-2 border-editorial-text">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-[#1B3A5C] flex items-center justify-center">
                <span className="text-white font-black text-xs tracking-wide">CM</span>
              </div>
              <span className="font-black text-xl text-editorial-text tracking-wide uppercase">
                Curated<span className="text-[#E85D04]">.</span>Media
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <span className="p-2">
                <Search size={18} className="text-editorial-text" />
              </span>
              <span className="md:hidden p-2">
                <Menu size={18} className="text-editorial-text" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

function NavbarContent() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeTopic = searchParams.get('topic') || '全部'

  const today = new Date().toLocaleDateString('zh-TW', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
  })

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchOpen(false)
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Top bar */}
      <div className="bg-[#1B3A5C] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between">
          <span suppressHydrationWarning className="text-xs tracking-editorial text-blue-200 hidden sm:block">{today}</span>
          <div className="flex items-center gap-4 ml-auto sm:ml-0">
            {/* 桌面顯示完整連結，手機隱藏次要項目 */}
            <Link href="/profile" className="sm:block hidden text-xs text-blue-200 hover:text-white transition-colors tracking-editorial uppercase">
              個人設定
            </Link>
            <Link href="/newsletters" className="sm:block hidden text-xs text-blue-200 hover:text-white transition-colors tracking-editorial uppercase">
              電子報紀錄
            </Link>
            <Link href="/admin" className="sm:inline hidden text-xs text-blue-200 hover:text-white transition-colors tracking-editorial uppercase">
              後台
            </Link>
            <Link href="/subscribe" className="text-xs bg-[#E85D04] text-white px-3 py-1 font-bold tracking-editorial uppercase hover:bg-orange-500 transition-colors">
              訂閱電子報
            </Link>
          </div>
        </div>
      </div>

      {/* Main nav */}
      <div className="bg-white border-b-2 border-editorial-text">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-[#1B3A5C] flex items-center justify-center">
                <span className="text-white font-black text-xs tracking-wide">CM</span>
              </div>
              <span className="font-black text-xl text-editorial-text tracking-wide uppercase">
                Curated<span className="text-[#E85D04]">.</span>Media
              </span>
            </Link>

            {/* Desktop topic nav */}
            <nav className="hidden md:flex items-center gap-0">
              {TOPICS.filter(t => t !== '全部').map((topic) => (
                <Link
                  key={topic}
                  href={`/?topic=${encodeURIComponent(topic)}`}
                  className={`relative px-4 py-4 text-[15px] font-bold tracking-editorial uppercase transition-colors group ${
                    activeTopic === topic
                      ? 'text-[#E85D04]'
                      : 'text-editorial-text hover:text-[#E85D04]'
                  }`}
                >
                  {topic}
                  <span className={`absolute bottom-0 left-0 right-0 h-0.5 bg-[#E85D04] transition-transform origin-left ${
                    activeTopic === topic ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`} />
                </Link>
              ))}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                className="p-2 hover:bg-gray-100 transition-colors"
                aria-label="搜尋"
              >
                <Search size={18} className="text-editorial-text" />
              </button>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="md:hidden p-2 hover:bg-gray-100 transition-colors"
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>

          {/* Search bar */}
          {searchOpen && (
            <div className="pb-3">
              <form onSubmit={handleSearch} className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜尋文章..."
                  className="flex-1 border-2 border-editorial-text px-3 py-2 text-sm focus:outline-none focus:border-[#E85D04]"
                  autoFocus
                />
                <button
                  type="submit"
                  className="bg-[#1B3A5C] text-white px-4 py-2 text-sm font-bold tracking-editorial uppercase hover:bg-[#0f2540] transition-colors"
                >
                  搜尋
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden bg-white border-b-2 border-editorial-text">
          <nav className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-1">
            {TOPICS.filter(t => t !== '全部').map((topic) => (
              <Link
                key={topic}
                href={`/?topic=${encodeURIComponent(topic)}`}
                onClick={() => setMenuOpen(false)}
                className="py-2 text-sm font-bold tracking-editorial uppercase text-editorial-text hover:text-[#E85D04] border-b border-editorial-border"
              >
                {topic}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}

export default function Navbar() {
  return (
    <Suspense fallback={<NavbarFallback />}>
      <NavbarContent />
    </Suspense>
  )
}
