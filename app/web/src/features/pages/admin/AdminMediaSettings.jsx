'use client'

import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import AdminLayout from '@/components/admin/AdminLayout'
import { AdminSettingsSkeleton } from '@/components/admin/AdminSkeletons'
import { admin } from '@/api/client'
import {
  Globe, Calendar, Brain, Bell, Tag, Plus, X, Trash2,
  Save, CheckCircle, AlertCircle,
  Youtube, Mic, Rss, FileText, Info
} from 'lucide-react'
import { AdminPageGuide } from '@/components/admin/AdminUI'

// ── Toggle ────────────────────────────────────────────────────────────────────

function Toggle({ value, onChange, color = '#E85D04' }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`relative w-10 h-5 rounded-full transition-colors ${value ? '' : 'bg-gray-200'}`}
      style={value ? { backgroundColor: color } : {}}
    >
      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  )
}

// ── Section card ──────────────────────────────────────────────────────────────

function SectionCard({ icon: Icon, title, color, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
          <Icon size={14} style={{ color }} />
        </div>
        <h3 className="font-bold text-[14px] text-gray-900">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

// ── Tag input ─────────────────────────────────────────────────────────────────

function TagInput({ tags, onChange, placeholder, color = '#E85D04' }) {
  const [input, setInput] = useState('')

  function addTag() {
    const val = input.trim()
    if (val && !tags.includes(val)) {
      onChange([...tags, val])
    }
    setInput('')
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {tags.map(tag => (
          <span
            key={tag}
            className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium"
            style={{ backgroundColor: `${color}15`, color }}
          >
            {tag}
            <button onClick={() => onChange(tags.filter(t => t !== tag))} className="hover:opacity-70">
              <X size={9} />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
          placeholder={placeholder}
          className="flex-1 text-[12px] border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-200"
        />
        <button
          onClick={addTag}
          className="text-[11px] px-3 py-1.5 rounded-lg font-semibold text-white"
          style={{ backgroundColor: color }}
        >
          加入
        </button>
      </div>
    </div>
  )
}

function slugifyContentTypeId(value = '') {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function buildEmptyContentType() {
  return {
    id: '',
    label: '',
    short_label: '',
    min_words: 1800,
    max_words: 2600,
    description: '',
    prompt_goal: '',
    structure: ['## 背景與問題', '## 核心內容', '## 對台灣的意義', '## 後續觀察'],
    enabled: true,
    system: false,
    sort_order: 90,
  }
}

function structureToText(structure) {
  return Array.isArray(structure) ? structure.join('\n') : ''
}

function textToStructure(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
}

function cloneSettingsSnapshot(value) {
  return JSON.parse(JSON.stringify(value || {}))
}

function serializeSettingsSnapshot(value) {
  return JSON.stringify({
    ...cloneSettingsSnapshot(value),
    content_types: (value?.content_types || []).map((item) => ({
      ...item,
      structure: textToStructure(structureToText(item.structure))
    }))
  })
}

const SETTINGS_SECTIONS = [
  { key: 'sources', label: '內容來源', icon: Globe },
  { key: 'schedule', label: '發送排程', icon: Calendar },
  { key: 'topics', label: '主題篩選', icon: Tag },
  { key: 'content-types', label: '內容類型', icon: FileText },
  { key: 'ai', label: 'AI 設定', icon: Brain },
  { key: 'notifications', label: '通知設定', icon: Bell },
]

// ── Main page ─────────────────────────────────────────────────────────────────

const REGION_TABS = [
  { key: 'all', label: '全部' },
  { key: 'north_america', label: '北美' },
  { key: 'europe', label: '歐洲' },
  { key: 'northeast_asia', label: '東北亞' },
  { key: 'southeast_asia', label: '東南亞' },
  { key: 'greater_china', label: '大中華' },
]

const SOURCE_TYPE_LABELS = {
  media: '媒體', official: '官方', research: '研究', community: '社群',
}

export default function AdminMediaSettings() {
  const qc = useQueryClient()
  const [saved, setSaved] = useState(false)
  const [activeSection, setActiveSection] = useState('sources')
  const [newSource, setNewSource] = useState({ type: 'web', host: '', label: '', region: 'greater_china' })
  const [showAddSource, setShowAddSource] = useState(false)
  const [showAddContentType, setShowAddContentType] = useState(false)
  const [newContentType, setNewContentType] = useState(buildEmptyContentType())
  const [activeRegionTab, setActiveRegionTab] = useState('all')

  const [settings, setSettings] = useState(null)
  const [baselineSettings, setBaselineSettings] = useState(null)
  const sectionRefs = useRef({})

  const { data: settingsData } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => admin.getSettings(),
  })

  const { data: sourcesData } = useQuery({
    queryKey: ['admin-sources'],
    queryFn: () => admin.getSources(),
  })

  // Initialize settings from API data
  useEffect(() => {
    if (!settingsData) return
    if (!settings) setSettings(cloneSettingsSnapshot(settingsData))
    if (!baselineSettings) setBaselineSettings(cloneSettingsSnapshot(settingsData))
  }, [settingsData, settings, baselineSettings])

  const isDirty = useMemo(() => {
    if (!settings || !baselineSettings) return false
    return serializeSettingsSnapshot(settings) !== serializeSettingsSnapshot(baselineSettings)
  }, [settings, baselineSettings])

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!isDirty) return
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  useEffect(() => {
    const sections = Object.entries(sectionRefs.current)
      .filter(([, element]) => element)
      .map(([key, element]) => ({ key, element }))

    if (!sections.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) {
          setActiveSection(visible.target.dataset.sectionKey)
        }
      },
      { rootMargin: '-120px 0px -55% 0px', threshold: [0.1, 0.25, 0.5] }
    )

    sections.forEach(({ element }) => observer.observe(element))
    return () => observer.disconnect()
  }, [settings])

  const [mediaSettingsError, setMediaSettingsError] = useState(null)
  const handleMediaError = (label) => (err) => {
    const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '操作失敗'
    setMediaSettingsError(`${label}：${msg}`)
    setTimeout(() => setMediaSettingsError(null), 6000)
  }

  const updateSettings = useMutation({
    mutationFn: (data) => admin.updateSettings(data),
    onSuccess: (response) => {
      setSaved(true)
      if (response?.settings) {
        const nextSettings = cloneSettingsSnapshot(response.settings)
        setSettings(nextSettings)
        setBaselineSettings(nextSettings)
      }
      qc.invalidateQueries({ queryKey: ['admin-settings'] })
      setTimeout(() => setSaved(false), 2500)
    },
    onError: handleMediaError('儲存設定'),
  })

  const addSourceMutation = useMutation({
    mutationFn: (src) => admin.addSource(src),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-sources'] })
      setNewSource({ type: 'web', host: '', label: '', region: 'greater_china' })
      setShowAddSource(false)
    },
    onError: handleMediaError('新增來源'),
  })

  const toggleSourceMutation = useMutation({
    mutationFn: ({ type, host, enabled }) => admin.updateSource({ type, host, enabled }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-sources'] }),
    onError: handleMediaError('更新來源'),
  })

  const deleteSourceMutation = useMutation({
    mutationFn: ({ type, host }) => admin.deleteSource({ type, host }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-sources'] }),
    onError: handleMediaError('刪除來源'),
  })

  if (!settings) {
    return (
      <AdminLayout>
        <AdminSettingsSkeleton />
      </AdminLayout>
    )
  }

  const mediaSettingsErrorBanner = mediaSettingsError && (
    <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm">
      <span className="font-semibold">操作失敗</span>
      <span>{mediaSettingsError}</span>
    </div>
  )

  // Build region-based source list from registry
  const regionSources = {}
  const nonWebSources = []
  if (sourcesData) {
    if (sourcesData.regions) {
      Object.entries(sourcesData.regions).forEach(([regionKey, regionData]) => {
        regionSources[regionKey] = (regionData.sources || []).map(s => ({ ...s, regionKey, regionLabel: regionData.label }))
      })
    }
    ;['youtube', 'podcast'].forEach(type => {
      (sourcesData[type] || []).forEach(s => {
        nonWebSources.push({ type, ...(typeof s === 'string' ? { host: s, label: s, enabled: true } : s) })
      })
    })
  }
  const filteredRegionSources = activeRegionTab === 'all'
    ? Object.values(regionSources).flat()
    : regionSources[activeRegionTab] || []
  const allSourcesList = [...filteredRegionSources, ...(activeRegionTab === 'all' ? nonWebSources : [])]

  const DAYS = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday']
  const DAYS_ZH = ['週日','週一','週二','週三','週四','週五','週六']

  function scrollToSection(key) {
    setActiveSection(key)
    sectionRefs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleSaveAll() {
    updateSettings.mutate(settings)
  }

  function handleResetDraft() {
    if (!baselineSettings) return
    setSettings(cloneSettingsSnapshot(baselineSettings))
    setSaved(false)
  }

  function updateContentType(index, patch) {
    setSettings(s => ({
      ...s,
      content_types: (s.content_types || []).map((item, itemIndex) => (
        itemIndex === index ? { ...item, ...patch } : item
      ))
    }))
  }

  function removeContentType(index) {
    setSettings(s => ({
      ...s,
      content_types: (s.content_types || []).filter((_, itemIndex) => itemIndex !== index)
    }))
  }

  function addContentType() {
    const id = slugifyContentTypeId(newContentType.id || newContentType.label)
    if (!id || !newContentType.label.trim()) {
      window.alert('請至少輸入內容類型代碼與名稱')
      return
    }
    if ((settings.content_types || []).some(item => item.id === id)) {
      window.alert(`內容類型代碼 ${id} 已存在`)
      return
    }
    setSettings(s => ({
      ...s,
      content_types: [
        ...(s.content_types || []),
        {
          ...newContentType,
          id,
          short_label: newContentType.short_label.trim() || newContentType.label.trim(),
          structure: textToStructure(structureToText(newContentType.structure))
        }
      ]
    }))
    setNewContentType(buildEmptyContentType())
    setShowAddContentType(false)
  }

  return (
    <AdminLayout>
      {mediaSettingsErrorBanner}
      <div className="p-6 max-w-[920px] mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[22px] font-black text-gray-900">媒體設定</h1>
              {isDirty && (
                <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                  尚有未儲存變更
                </span>
              )}
            </div>
            <p className="text-[13px] text-gray-500 mt-0.5">來源管理、發送排程、主題篩選、AI 設定</p>
            <p className="text-[11px] text-gray-400 mt-2">
              調整來源、內容類型與 AI 參數後，記得儲存；離開頁面前若仍有未儲存內容，系統會提醒你。
            </p>
          </div>
          <button
            onClick={handleSaveAll}
            disabled={updateSettings.isPending || !isDirty}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#E85D04] text-white font-bold rounded-lg text-[13px] hover:bg-[#d44f00] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saved ? (
              <><CheckCircle size={14} />已儲存</>
            ) : updateSettings.isPending ? (
              <>儲存中…</>
            ) : (
              <><Save size={14} />儲存所有設定</>
            )}
          </button>
        </div>

        <AdminPageGuide storageKey="settings" title="媒體設定：控制整個平台的運作規則">
          這是後台的「控制中樞」，設定一次就長期生效。分成四個區塊：
          <br />
          <strong>① 新聞來源</strong> — 決定 AI 偵察員要去哪些網站抓新聞。開關可以即時生效，不需要儲存。可以新增 YouTube 頻道、Podcast、或特定網站。
          <strong>② 主題篩選</strong> — 設定白名單（只報這些議題）和黑名單（永遠略過這些主題），讓 AI 只抓符合媒體定位的內容。
          <strong>③ 電子報排程</strong> — 設定每週固定哪天幾點自動生成電子報草稿，以及每期最多收錄幾篇文章。
          <strong>④ AI 模型與預算</strong> — 選擇使用的 LLM 模型（影響文字品質與費用），設定月度預算上限。
          <br /><br />
          <strong>注意：</strong>除了來源開關是即時生效，其他設定都需要點右上角「儲存所有設定」才會生效。離開頁面前若有未儲存內容，系統會提醒你。
        </AdminPageGuide>

        <div className="sticky top-0 z-20 mb-5 rounded-2xl border border-gray-200 bg-[#F4F5F7]/95 p-3 backdrop-blur-sm">
          <div className="flex flex-wrap gap-2">
            {SETTINGS_SECTIONS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => scrollToSection(key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[12px] font-semibold transition-colors ${
                  activeSection === key
                    ? 'border-[#E85D04] bg-orange-50 text-[#E85D04]'
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={13} />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-5">

          {/* ── Content sources (region tabs) ── */}
          <section
            id="settings-sources"
            data-section-key="sources"
            ref={(element) => { sectionRefs.current.sources = element }}
            className="scroll-mt-24"
          >
          <SectionCard icon={Globe} title="內容來源（按區域）" color="#3B82F6">
            <div className="mb-4 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] leading-relaxed text-blue-800">
              來源的啟用 / 停用與刪除會<strong>立即生效</strong>；本頁其他區塊（主題、內容類型、AI 參數、通知）仍需按下「儲存所有設定」才會寫入。
            </div>
            {/* Region tabs */}
            <div className="flex flex-wrap gap-1 mb-4 border-b border-gray-100 pb-3">
              {REGION_TABS.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveRegionTab(tab.key)}
                  className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition-colors ${
                    activeRegionTab === tab.key
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {tab.label}
                  {tab.key !== 'all' && regionSources[tab.key] && (
                    <span className="ml-1 text-[10px] opacity-70">{regionSources[tab.key].length}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="space-y-2 mb-4">
              {allSourcesList.length === 0 ? (
                <p className="text-[13px] text-gray-400">此區域尚無設定來源</p>
              ) : (
                allSourcesList.map((src, i) => (
                  <div key={i} className="flex items-center gap-3 py-2 border-b border-gray-50">
                    {src.type === 'youtube' ? <Youtube size={13} className="text-red-500" />
                      : src.type === 'podcast' ? <Mic size={13} className="text-purple-500" />
                      : <Rss size={13} className="text-blue-500" />}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-gray-800">{src.label || src.host}</span>
                        {src.type && SOURCE_TYPE_LABELS[src.type] && (
                          <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">
                            {SOURCE_TYPE_LABELS[src.type]}
                          </span>
                        )}
                        {src.lang && src.lang !== 'zh' && (
                          <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-blue-50 text-blue-500">
                            {src.lang.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-400 font-mono truncate">{src.host}</div>
                    </div>
                    <Toggle
                      value={src.enabled !== false}
                      onChange={(v) => toggleSourceMutation.mutate({ type: src.type || 'web', host: src.host, enabled: v })}
                      color="#3B82F6"
                    />
                    <button
                      onClick={() => deleteSourceMutation.mutate({ type: src.type || 'web', host: src.host })}
                      className="text-gray-300 hover:text-red-500 transition-colors"
                      title={`刪除來源 ${src.label || src.host}`}
                      aria-label={`刪除來源 ${src.label || src.host}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {showAddSource ? (
              <div className="bg-blue-50 rounded-lg p-4 space-y-3">
                <h4 className="text-[12px] font-bold text-blue-700">新增來源</h4>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newSource.type}
                    onChange={e => setNewSource(s => ({ ...s, type: e.target.value }))}
                    className="text-[12px] border border-gray-200 rounded-lg px-2 py-1.5 bg-white"
                  >
                    <option value="web">Web</option>
                    <option value="youtube">YouTube</option>
                    <option value="podcast">Podcast</option>
                  </select>
                  <select
                    value={newSource.region}
                    onChange={e => setNewSource(s => ({ ...s, region: e.target.value }))}
                    className="text-[12px] border border-gray-200 rounded-lg px-2 py-1.5 bg-white"
                  >
                    {REGION_TABS.filter(t => t.key !== 'all').map(t => (
                      <option key={t.key} value={t.key}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <input
                  value={newSource.host}
                  onChange={e => setNewSource(s => ({ ...s, host: e.target.value }))}
                  placeholder="domain.com"
                  className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-1.5"
                />
                <input
                  value={newSource.label}
                  onChange={e => setNewSource(s => ({ ...s, label: e.target.value }))}
                  placeholder="顯示名稱"
                  className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-1.5"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAddSource(false)}
                    className="flex-1 py-1.5 border border-gray-200 rounded-lg text-[12px] text-gray-600"
                  >
                    取消
                  </button>
                  <button
                    onClick={() => addSourceMutation.mutate(newSource)}
                    disabled={!newSource.host}
                    className="flex-1 py-1.5 bg-blue-600 text-white font-semibold rounded-lg text-[12px] disabled:opacity-50"
                  >
                    新增
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowAddSource(true)}
                className="flex items-center gap-1.5 text-[12px] text-blue-600 font-semibold hover:underline"
              >
                <Plus size={13} />
                新增來源
              </button>
            )}
          </SectionCard>
          </section>

          {/* ── Newsletter schedule ── */}
          <section
            id="settings-schedule"
            data-section-key="schedule"
            ref={(element) => { sectionRefs.current.schedule = element }}
            className="scroll-mt-24"
          >
          <SectionCard icon={Calendar} title="發送排程" color="#10B981">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1.5">發送日</label>
                <select
                  value={settings.newsletter_schedule?.day || 'monday'}
                  onChange={e => setSettings(s => ({
                    ...s,
                    newsletter_schedule: { ...s.newsletter_schedule, day: e.target.value }
                  }))}
                  className="w-full text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  {DAYS.map((d, i) => <option key={d} value={d}>{DAYS_ZH[i]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1.5">發送時間</label>
                <select
                  value={settings.newsletter_schedule?.hour ?? 8}
                  onChange={e => setSettings(s => ({
                    ...s,
                    newsletter_schedule: { ...s.newsletter_schedule, hour: Number(e.target.value) }
                  }))}
                  className="w-full text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  {[6,7,8,9,10,11,12,18,20,21].map(h => (
                    <option key={h} value={h}>{h.toString().padStart(2,'0')}:00</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1.5">每份最多文章數</label>
                <input
                  type="number"
                  min={1} max={10}
                  value={settings.newsletter_max_articles || 5}
                  onChange={e => setSettings(s => ({ ...s, newsletter_max_articles: Number(e.target.value) }))}
                  className="w-full text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[13px] font-semibold text-gray-700">自動發送</div>
                  <div className="text-[11px] text-gray-400">無須人工核准直接發送</div>
                </div>
                <Toggle
                  value={settings.auto_send || false}
                  onChange={v => setSettings(s => ({ ...s, auto_send: v }))}
                  color="#10B981"
                />
              </div>
            </div>
          </SectionCard>
          </section>

          {/* ── Topic filter ── */}
          <section
            id="settings-topics"
            data-section-key="topics"
            ref={(element) => { sectionRefs.current.topics = element }}
            className="scroll-mt-24"
          >
          <SectionCard icon={Tag} title="主題篩選" color="#E85D04">
            <div className="space-y-5">
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-1">
                  最低重要度門檻（發布）
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range" min={1} max={10}
                    value={settings.min_importance_score || 5}
                    onChange={e => setSettings(s => ({ ...s, min_importance_score: Number(e.target.value) }))}
                    className="flex-1"
                  />
                  <span className="text-[16px] font-black text-[#E85D04] w-8 text-center">
                    {settings.min_importance_score || 5}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-2">白名單主題（只追蹤這些）</label>
                <TagInput
                  tags={settings.topic_whitelist || []}
                  onChange={v => setSettings(s => ({ ...s, topic_whitelist: v }))}
                  placeholder="輸入主題後按 Enter"
                  color="#E85D04"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-2">黑名單主題（排除這些）</label>
                <TagInput
                  tags={settings.topic_blacklist || []}
                  onChange={v => setSettings(s => ({ ...s, topic_blacklist: v }))}
                  placeholder="輸入要排除的主題"
                  color="#6B7280"
                />
              </div>
            </div>
          </SectionCard>
          </section>

          {/* ── Content type registry ── */}
          <section
            id="settings-content-types"
            data-section-key="content-types"
            ref={(element) => { sectionRefs.current['content-types'] = element }}
            className="scroll-mt-24"
          >
          <SectionCard icon={FileText} title="內容類型" color="#F97316">
            <div className="space-y-4">
              <div className="text-[12px] text-gray-500 leading-relaxed">
                這裡定義網站預設的文章類型，會同步影響抓稿分類、撰稿引擎規格、前台 badge 與後台篩選。建議保留穩定的英文代碼，中文名稱與字數範圍可自由調整。
              </div>

              {(settings.content_types || []).map((item, index) => (
                <div key={`${item.id}-${index}`} className="border border-gray-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="text-[13px] font-bold text-gray-900">{item.label || item.id}</div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        item.system ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {item.system ? '系統預設' : '自訂'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Toggle
                        value={item.enabled !== false}
                        onChange={v => updateContentType(index, { enabled: v })}
                        color="#F97316"
                      />
                      {!item.system && (
                        <button
                          onClick={() => removeContentType(index)}
                          className="text-gray-300 hover:text-red-500 transition-colors"
                          title="刪除此自訂內容類型"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1">代碼</label>
                      <input
                        value={item.id}
                        disabled={item.system}
                        onChange={e => updateContentType(index, { id: slugifyContentTypeId(e.target.value) })}
                        className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2 disabled:bg-gray-50 disabled:text-gray-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1">名稱</label>
                      <input
                        value={item.label || ''}
                        onChange={e => updateContentType(index, { label: e.target.value })}
                        className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1">短標籤</label>
                      <input
                        value={item.short_label || ''}
                        onChange={e => updateContentType(index, { short_label: e.target.value })}
                        className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1">排序</label>
                      <input
                        type="number"
                        min={1}
                        value={item.sort_order || 10}
                        onChange={e => updateContentType(index, { sort_order: Number(e.target.value) || 10 })}
                        className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1">最少字數</label>
                      <input
                        type="number"
                        min={500}
                        value={item.min_words || 1500}
                        onChange={e => updateContentType(index, { min_words: Number(e.target.value) || 1500 })}
                        className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1">最多字數</label>
                      <input
                        type="number"
                        min={500}
                        value={item.max_words || 2500}
                        onChange={e => updateContentType(index, { max_words: Number(e.target.value) || 2500 })}
                        className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 mb-1">說明</label>
                    <input
                      value={item.description || ''}
                      onChange={e => updateContentType(index, { description: e.target.value })}
                      className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 mb-1">撰稿目標</label>
                    <input
                      value={item.prompt_goal || ''}
                      onChange={e => updateContentType(index, { prompt_goal: e.target.value })}
                      className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 mb-1">建議章節骨架（每行一項）</label>
                    <textarea
                      value={structureToText(item.structure)}
                      onChange={e => updateContentType(index, { structure: textToStructure(e.target.value) })}
                      className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2 h-28 resize-none"
                    />
                  </div>
                </div>
              ))}

              {showAddContentType ? (
                <div className="bg-orange-50 rounded-lg p-4 space-y-3">
                  <h4 className="text-[12px] font-bold text-orange-700">新增自訂內容類型</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      value={newContentType.id}
                      onChange={e => setNewContentType(s => ({ ...s, id: slugifyContentTypeId(e.target.value) }))}
                      placeholder="英文代碼，例如 ceo_briefing"
                      className="text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                    />
                    <input
                      value={newContentType.label}
                      onChange={e => setNewContentType(s => ({ ...s, label: e.target.value }))}
                      placeholder="中文名稱"
                      className="text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                    />
                    <input
                      value={newContentType.short_label}
                      onChange={e => setNewContentType(s => ({ ...s, short_label: e.target.value }))}
                      placeholder="短標籤"
                      className="text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min={500}
                      value={newContentType.min_words}
                      onChange={e => setNewContentType(s => ({ ...s, min_words: Number(e.target.value) || 1500 }))}
                      placeholder="最少字數"
                      className="text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                    />
                    <input
                      type="number"
                      min={500}
                      value={newContentType.max_words}
                      onChange={e => setNewContentType(s => ({ ...s, max_words: Number(e.target.value) || 2500 }))}
                      placeholder="最多字數"
                      className="text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                    />
                  </div>
                  <input
                    value={newContentType.description}
                    onChange={e => setNewContentType(s => ({ ...s, description: e.target.value }))}
                    placeholder="這種文章的定位"
                    className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                  />
                  <input
                    value={newContentType.prompt_goal}
                    onChange={e => setNewContentType(s => ({ ...s, prompt_goal: e.target.value }))}
                    placeholder="撰稿目標"
                    className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2"
                  />
                  <textarea
                    value={structureToText(newContentType.structure)}
                    onChange={e => setNewContentType(s => ({ ...s, structure: textToStructure(e.target.value) }))}
                    placeholder="## 背景與問題"
                    className="w-full text-[12px] border border-gray-200 rounded-lg px-3 py-2 h-24 resize-none"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setShowAddContentType(false)
                        setNewContentType(buildEmptyContentType())
                      }}
                      className="flex-1 py-2 border border-gray-200 rounded-lg text-[12px] text-gray-600"
                    >
                      取消
                    </button>
                    <button
                      onClick={addContentType}
                      className="flex-1 py-2 bg-orange-600 text-white font-semibold rounded-lg text-[12px]"
                    >
                      新增
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowAddContentType(true)}
                  className="flex items-center gap-1.5 text-[12px] text-orange-600 font-semibold hover:underline"
                >
                  <Plus size={13} />
                  新增自訂內容類型
                </button>
              )}
            </div>
          </SectionCard>
          </section>

          {/* ── AI settings ── */}
          <section
            id="settings-ai"
            data-section-key="ai"
            ref={(element) => { sectionRefs.current.ai = element }}
            className="scroll-mt-24"
          >
          <SectionCard icon={Brain} title="AI 設定" color="#8B5CF6">
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-gray-100">
                <div>
                  <div className="text-[13px] font-semibold text-gray-700">啟用 LLM 處理</div>
                  <div className="text-[11px] text-gray-400">關閉後 AI 評分與摘要功能停用</div>
                </div>
                <Toggle
                  value={settings.llm_enabled !== false}
                  onChange={v => setSettings(s => ({ ...s, llm_enabled: v }))}
                  color="#8B5CF6"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1.5">LLM 模型</label>
                <select
                  value={settings.llm_model || 'gpt-5-mini'}
                  onChange={e => setSettings(s => ({ ...s, llm_model: e.target.value }))}
                  className="w-full text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-200"
                >
                  <option value="gpt-5-mini">GPT-5 Mini（快速、主力）</option>
                  <option value="gpt-5-nano">GPT-5 Nano（超低成本）</option>
                  <option value="gpt-4o">GPT-4o（高品質）</option>
                  <option value="claude-3-haiku">Claude 3 Haiku（快速）</option>
                  <option value="claude-3-sonnet">Claude 3.5 Sonnet（均衡）</option>
                </select>
              </div>
              <div className="bg-violet-50 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle size={14} className="text-violet-500 mt-0.5 flex-shrink-0" />
                  <p className="text-[11px] text-violet-700">
                    LLM 設定會影響所有 AI Agent 的品質與速度。調整前請確認 API 金鑰配置正確。
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>
          </section>

          {/* ── Notifications ── */}
          <section
            id="settings-notifications"
            data-section-key="notifications"
            ref={(element) => { sectionRefs.current.notifications = element }}
            className="scroll-mt-24"
          >
          <SectionCard icon={Bell} title="通知設定" color="#F59E0B">
            <div className="space-y-3">
              {[
                { label: '電子報草稿完成時通知', key: 'notify_draft', default: true },
                { label: 'Pipeline 失敗時通知', key: 'notify_pipeline_fail', default: true },
                { label: '新讀者訂閱時通知', key: 'notify_new_reader', default: false },
                { label: '週報數據摘要', key: 'notify_weekly_report', default: true },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between py-2 border-b border-gray-50">
                  <span className="text-[13px] text-gray-700">{item.label}</span>
                  <Toggle
                    value={settings[item.key] !== undefined ? settings[item.key] : item.default}
                    onChange={v => setSettings(s => ({ ...s, [item.key]: v }))}
                    color="#F59E0B"
                  />
                </div>
              ))}
            </div>
          </SectionCard>
          </section>

        </div>

        {isDirty && (
          <div className="sticky bottom-4 mt-6 z-20 rounded-2xl border border-amber-200 bg-white/95 shadow-lg backdrop-blur-sm">
            <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="text-[13px] font-bold text-gray-900">你有尚未儲存的媒體設定</div>
                <div className="text-[11px] text-gray-500 mt-0.5">
                  建議先儲存再離開頁面，避免來源、內容類型或 AI 參數改動遺失。
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleResetDraft}
                  className="px-4 py-2 text-[12px] font-semibold text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  還原到上次儲存
                </button>
                <button
                  onClick={handleSaveAll}
                  disabled={updateSettings.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-[#E85D04] text-white font-bold rounded-lg text-[12px] hover:bg-[#d44f00] disabled:opacity-50"
                >
                  {updateSettings.isPending ? '儲存中…' : <><Save size={14} />立即儲存</>}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
