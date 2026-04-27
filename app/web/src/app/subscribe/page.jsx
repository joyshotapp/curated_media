'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/shared/Footer'

function generateUserId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

export default function SubscribePage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    setError('')
    try {
      const userId = generateUserId()
      const res = await fetch(`/api/profile/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (!res.ok) throw new Error('訂閱失敗，請稍後再試')
      localStorage.setItem('cm_user_id', userId)
      router.push('/profile')
    } catch (err) {
      setError(err.message || '訂閱失敗，請稍後再試')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f1eb]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="w-full max-w-md">
          <div className="text-xs tracking-wide text-[#E85D04] uppercase mb-3 font-bold">
            SUBSCRIBE
          </div>
          <h1 className="text-4xl font-black tracking-tight text-[#0f1f35] mb-4 leading-tight">
            加入 Curated Media<span className="text-[#E85D04]">。</span>
          </h1>
          <p className="text-[#4a5568] text-sm leading-relaxed mb-8">
            每週精選全球科技與商業深度報導，AI 策略分析直送信箱。訂閱後完成個人化設定，即可收到量身訂製內容。
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold tracking-wide text-[#0f1f35] uppercase mb-2">
                Email 地址
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="w-full border border-[#d1c9be] bg-white px-4 py-3 text-sm text-[#0f1f35] placeholder-[#9e9389] focus:outline-none focus:border-[#E85D04] transition-colors"
              />
            </div>
            {error && (
              <p className="text-sm text-red-600 font-bold">{error}</p>
            )}
            <button
              type="submit"
              disabled={loading || !email}
              className="w-full bg-[#E85D04] text-white py-3 text-sm font-black tracking-editorial uppercase hover:bg-orange-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? '處理中...' : '立即訂閱 →'}
            </button>
          </form>
          <p className="text-xs text-[#9e9389] mt-6 leading-relaxed">
            訂閱即表示您同意接收 Curated Media 電子報。您可隨時取消訂閱。
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}

