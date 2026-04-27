import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/shared/Footer'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-editorial-bg flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-20">
        <div className="text-center max-w-xl">
          <div className="text-6xl font-black text-editorial-muted mb-4">404</div>
          <h1 className="text-3xl font-black text-editorial-text mb-4">找不到你要的頁面</h1>
          <p className="text-editorial-muted leading-relaxed mb-8">
            這個網址可能已被搬移、整併，或尚未建立。你可以先回到首頁繼續瀏覽精選內容。
          </p>
          <Link
            href="/"
            className="inline-flex bg-[#1B3A5C] text-white px-6 py-3 font-bold tracking-editorial uppercase text-sm hover:bg-[#0f2540] transition-colors"
          >
            回首頁
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  )
}
