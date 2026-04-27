import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/shared/Footer'

export const metadata = {
  title: '關於 Curated Media',
  description: '了解 Curated Media 如何為決策者策展科技、財經、政策與供應鏈的精選內容。',
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-editorial-bg">
      <Navbar />

      <section className="bg-[#1B3A5C] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
          <div className="text-xs tracking-editorial uppercase text-blue-300 mb-3">About</div>
          <h1 className="text-4xl font-black leading-tight mb-4">為決策者策展，而不是為流量堆砌內容。</h1>
          <p className="text-blue-100 text-lg leading-relaxed max-w-3xl">
            Curated Media 以科技、財經、政策與供應鏈為核心，將大量訊號整理成可快速判讀、可直接行動的內容產品。
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="bg-white border border-editorial-border p-8">
          <h2 className="text-xl font-black text-editorial-text mb-3">我們如何工作</h2>
          <p className="text-editorial-muted leading-relaxed">
            前台提供面向讀者的精選閱讀體驗，後台則以編輯流程為核心，讓媒體負責人可管理選題、文章、電子報、讀者洞察與 AI 成本。
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            ['精選而非堆量', '每篇內容都以摘要、決策意義與後續觀察為核心結構。'],
            ['工作流程導向', '編輯室、選題局與電子報台共同構成真正可經營的內容系統。'],
            ['SEO 與可索引性', '站點以 Next.js SSR/metadata/結構化資料支援搜尋能見度。'],
          ].map(([title, description]) => (
            <div key={title} className="bg-white border border-editorial-border p-6">
              <h3 className="font-black text-editorial-text mb-2">{title}</h3>
              <p className="text-sm text-editorial-muted leading-relaxed">{description}</p>
            </div>
          ))}
        </div>

        <div className="border-t-2 border-editorial-text pt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="bg-[#1B3A5C] text-white px-6 py-3 text-sm font-bold tracking-editorial uppercase hover:bg-[#0f2540] transition-colors"
          >
            回到首頁
          </Link>
          <Link
            href="/profile"
            className="border border-editorial-text text-editorial-text px-6 py-3 text-sm font-bold tracking-editorial uppercase hover:bg-editorial-text hover:text-white transition-colors"
          >
            設定我的偏好
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  )
}
