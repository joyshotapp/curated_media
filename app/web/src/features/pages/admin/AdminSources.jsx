'use client'

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { admin } from '@/api/client'
import AdminLayout from '@/components/admin/AdminLayout'
import { Plus, Trash2, ToggleLeft, ToggleRight, Globe, Youtube, Mic, X } from 'lucide-react'

const TYPE_LABELS = { web: '網頁媒體', youtube: 'YouTube', podcast: 'Podcast' }
const TYPE_ICONS = { web: Globe, youtube: Youtube, podcast: Mic }
const TYPE_COLORS = { web: 'bg-blue-50 border-blue-200', youtube: 'bg-red-50 border-red-200', podcast: 'bg-purple-50 border-purple-200' }

function AddModal({ onClose, onAdd }) {
  const [form, setForm] = useState({ type: 'web', host: '', label: '' })
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="font-black text-gray-900">新增來源</h3>
          <button onClick={onClose}><X size={18} className="text-gray-400" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">類型</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              <option value="web">網頁媒體</option>
              <option value="youtube">YouTube</option>
              <option value="podcast">Podcast</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Domain（如 www.example.com）</label>
            <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="www.example.com" value={form.host} onChange={e => setForm(f => ({ ...f, host: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">顯示名稱</label>
            <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="媒體名稱" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">取消</button>
          <button onClick={() => form.host && onAdd(form)} className="px-4 py-2 text-sm bg-[#1B3A5C] text-white rounded-lg font-semibold disabled:opacity-50" disabled={!form.host}>新增</button>
        </div>
      </div>
    </div>
  )
}

export default function AdminSources() {
  const qc = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [sourceError, setSourceError] = useState('')

  const handleSourceError = (err) => {
    const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || '操作失敗'
    setSourceError(msg)
    setTimeout(() => setSourceError(''), 6000)
  }

  const { data: registry, isLoading } = useQuery({ queryKey: ['admin-sources'], queryFn: () => admin.getSources() })

  const addMut = useMutation({ mutationFn: (data) => admin.addSource(data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-sources'] }); setShowAdd(false) }, onError: handleSourceError })
  const toggleMut = useMutation({ mutationFn: (data) => admin.updateSource(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-sources'] }), onError: handleSourceError })
  const deleteMut = useMutation({ mutationFn: (data) => admin.deleteSource(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-sources'] }), onError: handleSourceError })

  return (
    <AdminLayout>
      {sourceError && (
        <div className="fixed top-4 right-4 z-50 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm">
          {sourceError}
        </div>
      )}
      {showAdd && <AddModal onClose={() => setShowAdd(false)} onAdd={(data) => addMut.mutate(data)} />}

      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-gray-900">來源管理</h1>
            <p className="text-sm text-gray-500 mt-1">管理文章抓取來源白名單</p>
          </div>
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 bg-[#1B3A5C] text-white rounded-lg text-sm font-bold hover:bg-[#16304f]">
            <Plus size={14} />新增來源
          </button>
        </div>

        {isLoading ? (
          <p className="text-gray-400">載入中…</p>
        ) : (
          <div className="space-y-6">
            {Object.entries(registry || {}).map(([type, sources]) => {
              const Icon = TYPE_ICONS[type] || Globe
              return (
                <div key={type}>
                  <div className="flex items-center gap-2 mb-3">
                    <Icon size={16} className="text-gray-500" />
                    <h2 className="font-black text-sm uppercase tracking-wide text-gray-600">{TYPE_LABELS[type] || type}</h2>
                    <span className="text-xs text-gray-400">（{sources.filter(s => s.enabled).length}/{sources.length} 啟用）</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {sources.map(src => (
                      <div key={src.host} className={`border rounded-lg p-4 flex items-start justify-between gap-3 ${src.enabled ? TYPE_COLORS[type] || 'bg-gray-50 border-gray-200' : 'bg-gray-50 border-gray-200 opacity-60'}`}>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-gray-800">{src.label}</p>
                          <p className="text-xs text-gray-500 truncate">{src.host}</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            onClick={() => toggleMut.mutate({ type, host: src.host, enabled: !src.enabled })}
                            className="text-gray-500 hover:text-[#1B3A5C] transition-colors"
                            title={src.enabled ? '停用' : '啟用'}
                          >
                            {src.enabled ? <ToggleRight size={20} className="text-[#E85D04]" /> : <ToggleLeft size={20} />}
                          </button>
                          <button
                            onClick={() => deleteMut.mutate({ type, host: src.host })}
                            className="text-gray-400 hover:text-red-600 transition-colors p-0.5"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-8 bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-700">
          <strong>注意：</strong>修改僅在目前伺服器執行期間有效。重新啟動伺服器後將恢復預設設定。如需永久儲存，請連結資料庫持久化設定。
        </div>
      </div>
    </AdminLayout>
  )
}
