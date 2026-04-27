'use client'

import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/shared/Footer'
import { profile as profileApi } from '@/api/client'
import { getTopicColor } from '@/utils/topicColors'
import { User, Save } from 'lucide-react'

const INDUSTRY_OPTIONS = ['製造業', '科技業', '金融業', '媒體業', '政府/學術', '顧問業', '其他']
const COMPANY_SIZES   = ['1-10', '11-50', '50-200', '200-1000', '1000+']
const EXPERTISE_LEVELS = [
  { value: 'beginner',      label: '入門' },
  { value: 'intermediate',  label: '中級' },
  { value: 'advanced',      label: '進階' },
  { value: 'expert',        label: '專家' },
]
const INTEREST_TOPICS = ['半導體', 'AI', '供應鏈', '雲端', '科技', '財經', '政策', '東南亞', '能源', '生技']

export default function Profile() {
  const qc = useQueryClient()
  const { data: profileData, isLoading, isError } = useQuery({
    queryKey: ['profile'],
    queryFn: profileApi.get,
    retry: false,
  })

  const [form, setForm] = useState({
    email: '',
    profession: '',
    industry: '',
    company_size: '',
    interests: [],
    expertise_level: 'intermediate',
    desired_action: '',
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (profileData) {
      setForm({
        email:          profileData.email || '',
        profession:     profileData.profession || '',
        industry:       profileData.industry || '',
        company_size:   profileData.company_size || '',
        interests:      profileData.interests || [],
        expertise_level:profileData.expertise_level || 'intermediate',
        desired_action: profileData.desired_action || '',
      })
    }
  }, [profileData])

  const mutation = useMutation({
    mutationFn: profileApi.update,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 5000)
    },
  })

  const toggleInterest = (topic) => {
    setForm((f) => ({
      ...f,
      interests: f.interests.includes(topic)
        ? f.interests.filter((t) => t !== topic)
        : [...f.interests, topic],
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    mutation.mutate(form)
  }

  return (
    <div className="min-h-screen bg-editorial-bg">
      <Navbar />

      {/* Page header */}
      <div className="bg-[#1B3A5C] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-center gap-3 mb-3">
            <User size={16} className="text-blue-300" />
            <span className="text-xs tracking-editorial uppercase text-blue-300">個人設定</span>
          </div>
          <h1 className="text-3xl font-black">個人化您的閱讀體驗</h1>
          <p className="text-blue-200 text-sm mt-2">設定職業背景與興趣主題，讓電子報更精準貼合您的需求</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        {isLoading ? (
          <div className="animate-pulse space-y-4">
            {Array(5).fill(0).map((_, i) => <div key={i} className="h-12 bg-gray-200" />)}
          </div>
        ) : isError ? (
          <div className="border-2 border-red-200 bg-red-50 p-6 text-sm text-red-700">
            無法載入個人設定。請確認後端服務正在執行（port 8787）。
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              {/* Left column */}
              <div className="space-y-6">
                <div className="border-b-2 border-editorial-text pb-2">
                  <h2 className="text-xs font-black tracking-wide uppercase text-editorial-muted">職業背景</h2>
                </div>

                <div>
                  <label className="block text-xs font-bold tracking-editorial uppercase text-editorial-muted mb-1.5">
                    電子信箱
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border-2 border-editorial-border px-4 py-3 text-sm focus:outline-none focus:border-[#1B3A5C]"
                    placeholder="your@email.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold tracking-editorial uppercase text-editorial-muted mb-1.5">
                    職稱 / 職業
                  </label>
                  <input
                    type="text"
                    value={form.profession}
                    onChange={(e) => setForm({ ...form, profession: e.target.value })}
                    className="w-full border-2 border-editorial-border px-4 py-3 text-sm focus:outline-none focus:border-[#1B3A5C]"
                    placeholder="例：營運經理、策略分析師"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold tracking-editorial uppercase text-editorial-muted mb-1.5">
                    產業別
                  </label>
                  <select
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    className="w-full border-2 border-editorial-border px-4 py-3 text-sm focus:outline-none focus:border-[#1B3A5C] bg-white"
                  >
                    <option value="">請選擇...</option>
                    {INDUSTRY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold tracking-editorial uppercase text-editorial-muted mb-1.5">
                    公司規模（人數）
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COMPANY_SIZES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setForm({ ...form, company_size: s })}
                        className={`px-4 py-2 text-xs font-bold border-2 transition-colors tracking-editorial ${
                          form.company_size === s
                            ? 'bg-[#1B3A5C] text-white border-[#1B3A5C]'
                            : 'text-editorial-text border-editorial-border hover:border-[#1B3A5C]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold tracking-editorial uppercase text-editorial-muted mb-1.5">
                    專業程度
                  </label>
                  <div className="flex gap-2">
                    {EXPERTISE_LEVELS.map(({ value, label }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setForm({ ...form, expertise_level: value })}
                        className={`flex-1 py-2.5 text-xs font-bold border-2 transition-colors tracking-editorial uppercase ${
                          form.expertise_level === value
                            ? 'bg-[#1B3A5C] text-white border-[#1B3A5C]'
                            : 'text-editorial-text border-editorial-border hover:border-[#1B3A5C]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold tracking-editorial uppercase text-editorial-muted mb-1.5">
                    訂閱電子報的主要目的
                  </label>
                  <input
                    type="text"
                    value={form.desired_action}
                    onChange={(e) => setForm({ ...form, desired_action: e.target.value })}
                    className="w-full border-2 border-editorial-border px-4 py-3 text-sm focus:outline-none focus:border-[#1B3A5C]"
                    placeholder="例：每週決策摘要、掌握產業動態"
                  />
                </div>
              </div>

              {/* Right column: Interest tags */}
              <div>
                <div className="border-b-2 border-editorial-text pb-2 mb-6">
                  <h2 className="text-xs font-black tracking-wide uppercase text-editorial-muted">感興趣的主題</h2>
                </div>
                <p className="text-sm text-editorial-muted mb-5 leading-relaxed">
                  選擇您關注的主題，電子報將優先納入相關報導。可多選。
                </p>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_TOPICS.map((topic) => {
                    const isSelected = form.interests.includes(topic)
                    const { bg } = getTopicColor(topic)
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleInterest(topic)}
                        className="px-4 py-2 text-sm font-black tracking-editorial border-2 transition-all"
                        style={{
                          borderColor: isSelected ? bg : '#E5E7EB',
                          backgroundColor: isSelected ? bg : 'transparent',
                          color: isSelected ? '#fff' : '#1A1A2E',
                        }}
                      >
                        {topic}
                      </button>
                    )
                  })}
                </div>

                {form.interests.length > 0 && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-100 text-xs text-blue-700">
                    已選擇 {form.interests.length} 個主題：{form.interests.join('、')}
                  </div>
                )}
              </div>
            </div>

            {/* Submit */}
            <div className="mt-10 pt-8 border-t-2 border-editorial-text flex items-center gap-4">
              <button
                type="submit"
                disabled={mutation.isPending}
                className="inline-flex items-center gap-2 bg-[#1B3A5C] text-white px-8 py-3 font-black tracking-editorial uppercase text-sm hover:bg-[#0f2540] transition-colors disabled:opacity-60"
              >
                <Save size={14} />
                {mutation.isPending ? '儲存中...' : '儲存設定'}
              </button>
              {saved && (
                <span className="text-sm text-green-600 font-bold tracking-editorial">
                  ✓ 已成功儲存
                </span>
              )}
              {mutation.isError && (
                <span className="text-sm text-red-600 font-bold">
                  儲存失敗，請稍後再試
                </span>
              )}
            </div>
          </form>
        )}
      </div>

      <Footer />
    </div>
  )
}
