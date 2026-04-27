'use client'

import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { admin } from '@/api/client'
import AdminLayout from '@/components/admin/AdminLayout'
import { Save, Plus, X, CheckCircle } from 'lucide-react'

// Legacy reference screen.
// The active routed settings page is `AdminMediaSettings.jsx` via `/admin/settings`.

const DAYS = [
  { value: 'monday', label: '週一' }, { value: 'tuesday', label: '週二' },
  { value: 'wednesday', label: '週三' }, { value: 'thursday', label: '週四' },
  { value: 'friday', label: '週五' }, { value: 'saturday', label: '週六' },
  { value: 'sunday', label: '週日' }
]

function TagInput({ label, tags, onChange }) {
  const [input, setInput] = useState('')
  const add = () => {
    const v = input.trim()
    if (v && !tags.includes(v)) { onChange([...tags, v]); setInput('') }
  }
  return (
    <div>
      <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">{label}</label>
      <div className="flex flex-wrap gap-1.5 mb-2 min-h-[32px] p-2 border border-gray-200 rounded-lg bg-gray-50">
        {tags.map(t => (
          <span key={t} className="flex items-center gap-1 bg-white border border-gray-200 text-xs font-medium px-2 py-0.5 rounded-full text-gray-700">
            {t}
            <button onClick={() => onChange(tags.filter(x => x !== t))} className="text-gray-400 hover:text-red-500"><X size={10} /></button>
          </span>
        ))}
        {tags.length === 0 && <span className="text-xs text-gray-400 self-center">（空）</span>}
      </div>
      <div className="flex gap-2">
        <input
          className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm"
          placeholder="輸入後按 Enter 或新增"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), add())}
        />
        <button onClick={add} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-semibold flex items-center gap-1">
          <Plus size={12} />新增
        </button>
      </div>
    </div>
  )
}

export default function AdminSettings() {
  const qc = useQueryClient()
  const [saved, setSaved] = useState(false)
  const [form, setForm] = useState(null)
  const [settingsError, setSettingsError] = useState('')

  const { data: settings } = useQuery({ queryKey: ['admin-settings'], queryFn: () => admin.getSettings() })
  useEffect(() => { if (settings && !form) setForm(settings) }, [settings])

  const saveMut = useMutation({
    mutationFn: (data) => admin.updateSettings(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-settings'] }); setSaved(true); setTimeout(() => setSaved(false), 3000) },
    onError: (err) => {
      const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '儲存失敗'
      setSettingsError(msg)
      setTimeout(() => setSettingsError(''), 6000)
    }
  })

  if (!form) return <AdminLayout><div className="p-8 text-gray-400">載入中…</div></AdminLayout>

  return (
    <AdminLayout>
      {settingsError && (
        <div className="fixed top-4 right-4 z-50 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm">
          {settingsError}
        </div>
      )}
      <div className="p-8 max-w-3xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black text-gray-900">系統設定</h1>
            <p className="text-sm text-gray-500 mt-1">電子報發送排程、內容篩選條件與系統參數</p>
          </div>
          <button
            onClick={() => saveMut.mutate(form)}
            disabled={saveMut.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-[#1B3A5C] text-white rounded-lg text-sm font-bold hover:bg-[#16304f] disabled:opacity-50"
          >
            {saved ? <CheckCircle size={14} /> : <Save size={14} />}
            {saved ? '已儲存' : saveMut.isPending ? '儲存中…' : '儲存設定'}
          </button>
        </div>

        <div className="space-y-8">
          {/* Newsletter schedule */}
          <section className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="font-black text-gray-800 mb-5 pb-3 border-b border-gray-100">電子報發送排程</h2>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">發送星期</label>
                <select
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  value={form.newsletter_schedule?.day || 'monday'}
                  onChange={e => setForm(f => ({ ...f, newsletter_schedule: { ...f.newsletter_schedule, day: e.target.value } }))}
                >
                  {DAYS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">發送時間（24小時制）</label>
                <input
                  type="number" min={0} max={23}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  value={form.newsletter_schedule?.hour ?? 8}
                  onChange={e => setForm(f => ({ ...f, newsletter_schedule: { ...f.newsletter_schedule, hour: parseInt(e.target.value) || 8 } }))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">每封最多文章數</label>
                <input
                  type="number" min={1} max={20}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  value={form.newsletter_max_articles ?? 5}
                  onChange={e => setForm(f => ({ ...f, newsletter_max_articles: parseInt(e.target.value) || 5 }))}
                />
              </div>
              <div className="flex items-center gap-3 pt-5">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <div
                    onClick={() => setForm(f => ({ ...f, auto_send: !f.auto_send }))}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${form.auto_send ? 'bg-[#E85D04]' : 'bg-gray-200'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all shadow ${form.auto_send ? 'left-5' : 'left-0.5'}`} />
                  </div>
                  <span className="text-sm font-medium text-gray-700">自動發送（草稿審核通過後自動寄出）</span>
                </label>
              </div>
            </div>
          </section>

          {/* Content filters */}
          <section className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="font-black text-gray-800 mb-5 pb-3 border-b border-gray-100">內容篩選條件</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">最低重要性分數（低於此分數的文章不進電子報）</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range" min={1} max={10}
                    className="flex-1"
                    value={form.min_importance_score ?? 5}
                    onChange={e => setForm(f => ({ ...f, min_importance_score: parseInt(e.target.value) }))}
                  />
                  <span className="w-8 text-center font-black text-[#E85D04]">{form.min_importance_score ?? 5}</span>
                </div>
              </div>
              <TagInput
                label="主題白名單（只收錄這些主題的文章，留空表示全收）"
                tags={form.topic_whitelist ?? []}
                onChange={v => setForm(f => ({ ...f, topic_whitelist: v }))}
              />
              <TagInput
                label="主題黑名單（排除這些主題）"
                tags={form.topic_blacklist ?? []}
                onChange={v => setForm(f => ({ ...f, topic_blacklist: v }))}
              />
            </div>
          </section>

          {/* LLM settings */}
          <section className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="font-black text-gray-800 mb-5 pb-3 border-b border-gray-100">AI 文稿設定</h2>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <div
                  onClick={() => setForm(f => ({ ...f, llm_enabled: !f.llm_enabled }))}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${form.llm_enabled ? 'bg-[#1B3A5C]' : 'bg-gray-200'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all shadow ${form.llm_enabled ? 'left-5' : 'left-0.5'}`} />
                </div>
                <div>
                  <span className="text-sm font-semibold text-gray-700">啟用 LLM 電子報生成</span>
                  <p className="text-xs text-gray-400">關閉後改用規則式模板（免費，但品質較低）</p>
                </div>
              </label>
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  )
}
