'use client'

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { admin } from '@/api/client'
import AdminLayout from '@/components/admin/AdminLayout'
import { Play, RefreshCw, CheckCircle, XCircle, Clock, Globe, Youtube, Mic } from 'lucide-react'

// Legacy reference screen.
// The active routed pipeline page is `AdminStoryPipeline.jsx` via `/admin/pipeline`.

const SOURCE_TYPES = [
  { value: 'web', label: '網頁媒體', icon: Globe },
  { value: 'youtube', label: 'YouTube', icon: Youtube },
  { value: 'podcast', label: 'Podcast', icon: Mic },
]

function StatusIcon({ status }) {
  if (status === 'succeeded') return <CheckCircle size={14} className="text-green-500" />
  if (status === 'failed') return <XCircle size={14} className="text-red-500" />
  return <Clock size={14} className="text-amber-500" />
}

function IngestForm({ onIngest, isPending }) {
  const [form, setForm] = useState({ sourceType: 'web', url: '', transcript: '' })
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
      <h2 className="font-black text-sm uppercase tracking-wide text-gray-600 mb-4">手動觸發抓取</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">來源類型</label>
          <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" value={form.sourceType} onChange={e => setForm(f => ({ ...f, sourceType: e.target.value }))}>
            {SOURCE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">URL（選填）</label>
          <input
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="https://example.com/article"
            value={form.url}
            onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
          />
        </div>
      </div>
      {form.sourceType !== 'web' && (
        <div className="mb-4">
          <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">逐字稿（選填，用於 Podcast / YouTube）</label>
          <textarea
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm h-20 resize-none"
            placeholder="貼入逐字稿內容…"
            value={form.transcript}
            onChange={e => setForm(f => ({ ...f, transcript: e.target.value }))}
          />
        </div>
      )}
      <button
        onClick={() => onIngest(form)}
        disabled={isPending}
        className="flex items-center gap-2 px-4 py-2 bg-[#E85D04] text-white rounded-lg text-sm font-bold hover:bg-orange-600 disabled:opacity-50"
      >
        {isPending ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
        {isPending ? '抓取中…' : '開始抓取'}
      </button>
    </div>
  )
}

export default function AdminPipeline() {
  const qc = useQueryClient()
  const [result, setResult] = useState(null)
  const [pipelineError, setPipelineError] = useState('')

  const { data, isLoading, refetch } = useQuery({ queryKey: ['pipeline-jobs'], queryFn: () => admin.pipeline(), refetchInterval: 10000 })
  const ingestMut = useMutation({
    mutationFn: (data) => admin.triggerIngest(data),
    onSuccess: (res) => { setResult(res); qc.invalidateQueries({ queryKey: ['pipeline-jobs'] }); refetch() },
    onError: (err) => {
      const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '觸發失敗'
      setPipelineError(msg)
      setTimeout(() => setPipelineError(''), 6000)
    }
  })

  const jobs = (data?.items ?? []).sort((a, b) => new Date(b.started_at) - new Date(a.started_at))

  return (
    <AdminLayout>
      {pipelineError && (
        <div className="fixed top-4 right-4 z-50 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm">
          {pipelineError}
        </div>
      )}
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-gray-900">Pipeline 監控</h1>
            <p className="text-sm text-gray-500 mt-1">手動觸發內容抓取，查看任務歷史</p>
          </div>
          <button onClick={() => refetch()} className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">
            <RefreshCw size={13} />重新整理
          </button>
        </div>

        <IngestForm onIngest={(data) => ingestMut.mutate(data)} isPending={ingestMut.isPending} />

        {/* Ingest result */}
        {result && (
          <div className={`mb-6 p-4 rounded-lg border text-sm ${result.ok ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
            {result.ok ? (
              <div>
                <p className="font-bold mb-1">抓取成功</p>
                <p>文章 ID: <code className="bg-green-100 px-1 rounded">{result.job?.result?.article_id}</code></p>
                {result.enriched?.duplicate_of && <p className="mt-1">⚠ 重複文章，歸入 {result.enriched.duplicate_of}</p>}
                <p className="mt-1">品質: {result.enriched?.quality} · 語言: {result.enriched?.language}</p>
              </div>
            ) : (
              <p className="font-bold">抓取失敗：{result.error}</p>
            )}
          </div>
        )}

        {/* Job table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
            <h2 className="font-black text-sm uppercase tracking-wide text-gray-600">任務歷史</h2>
            <span className="text-xs text-gray-400">每 10 秒自動更新</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase">狀態</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase">類型</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden md:table-cell">URL</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden lg:table-cell">結果</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase">開始時間</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">載入中…</td></tr>
              ) : jobs.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">尚無任務記錄</td></tr>
              ) : jobs.slice(0, 50).map(job => (
                <tr key={job.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <StatusIcon status={job.status} />
                      <span className={`text-xs font-bold ${job.status === 'succeeded' ? 'text-green-700' : job.status === 'failed' ? 'text-red-700' : 'text-amber-700'}`}>
                        {job.status === 'succeeded' ? '成功' : job.status === 'failed' ? '失敗' : '執行中'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs font-mono">{job.sourceType || job.workflow_name || '—'}</td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {job.sourceUrl ? (
                      <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline truncate max-w-[200px] block">{job.sourceUrl}</a>
                    ) : <span className="text-xs text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    {job.inserted_count != null ? (
                      <span className="text-xs text-gray-600">新增 {job.inserted_count} · 重複 {job.deduped_count ?? 0}</span>
                    ) : job.error_message ? (
                      <span className="text-xs text-red-500 truncate max-w-[150px] block">{job.error_message}</span>
                    ) : <span className="text-xs text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {job.started_at ? new Date(job.started_at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}
