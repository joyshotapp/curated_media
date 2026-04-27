'use client'

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { newsletters as nlApi, admin } from '@/api/client'
import { formatNewsletterError } from '@/utils/newsletterErrors'
import AdminLayout from '@/components/admin/AdminLayout'
import { Send, RefreshCw, Pencil, Eye, CheckCircle, X, Clock } from 'lucide-react'

function StatusBadge({ nl }) {
  if (nl.sent_at) return <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700">已發送</span>
  if (nl.status === 'review_passed') return <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">待發送</span>
  return <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">草稿</span>
}

function EditModal({ nl, onClose, onSave }) {
  const [content, setContent] = useState(nl.content || '')
  const [subject, setSubject] = useState(nl.subject || nl.title || '每週精選電子報')
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <h3 className="font-black text-gray-900">編輯電子報草稿</h3>
          <button onClick={onClose}><X size={18} className="text-gray-400 hover:text-gray-700" /></button>
        </div>
        <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">主旨</label>
            <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" value={subject} onChange={e => setSubject(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">內容</label>
            <textarea className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono h-64 resize-none" value={content} onChange={e => setContent(e.target.value)} />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 flex-shrink-0">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">取消</button>
          <button onClick={() => onSave({ content, subject })} className="px-4 py-2 text-sm bg-[#1B3A5C] text-white rounded-lg font-semibold">儲存</button>
        </div>
      </div>
    </div>
  )
}

function PreviewModal({ nl, onClose }) {
  const lines = (nl.content || '').split('\n')
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <h3 className="font-black text-gray-900">內容預覽</h3>
          <button onClick={onClose}><X size={18} className="text-gray-400" /></button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1">
          <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">{nl.content}</pre>
        </div>
      </div>
    </div>
  )
}

export default function AdminNewsletters() {
  const qc = useQueryClient()
  const [editing, setEditing] = useState(null)
  const [preview, setPreview] = useState(null)
  const [sending, setSending] = useState(null)
  const [newsletterError, setNewsletterError] = useState('')

  const handleNewsletterError = (err) => {
    const msg = formatNewsletterError(err)
    setNewsletterError(msg)
    setTimeout(() => setNewsletterError(''), 6000)
  }

  const { data, isLoading } = useQuery({ queryKey: ['newsletters'], queryFn: () => nlApi.list() })

  const generateMut = useMutation({
    mutationFn: () => nlApi.generate(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['newsletters'] }),
    onError: handleNewsletterError
  })
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => nlApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['newsletters'] }); setEditing(null) },
    onError: handleNewsletterError
  })
  const sendMut = useMutation({
    mutationFn: (id) => nlApi.send(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['newsletters'] }); setSending(null) },
    onError: handleNewsletterError
  })

  const items = data?.items ?? []
  const drafts = items.filter(n => !n.sent_at)
  const sent = items.filter(n => n.sent_at)

  return (
    <AdminLayout>
      {newsletterError && (
        <div className="fixed top-4 right-4 z-50 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm">
          {newsletterError}
        </div>
      )}
      {editing && (
        <EditModal
          nl={editing}
          onClose={() => setEditing(null)}
          onSave={(updated) => updateMut.mutate({ id: editing.id, data: updated })}
        />
      )}
      {preview && <PreviewModal nl={preview} onClose={() => setPreview(null)} />}
      {sending && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full text-center">
            <Send size={24} className="text-[#E85D04] mx-auto mb-3" />
            <p className="font-black text-gray-900 mb-2">確認發送？</p>
            <p className="text-sm text-gray-500 mb-6">發送後無法撤回，將寄送給所有訂閱讀者。</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setSending(null)} className="px-4 py-2 text-sm border border-gray-200 rounded-lg">取消</button>
              <button
                onClick={() => sendMut.mutate(sending.id)}
                disabled={sendMut.isPending}
                className="px-4 py-2 text-sm bg-[#E85D04] text-white rounded-lg font-semibold disabled:opacity-50"
              >
                {sendMut.isPending ? '發送中…' : '確認發送'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-gray-900">電子報控制台</h1>
            <p className="text-sm text-gray-500 mt-1">草稿 {drafts.length} 封 · 已發送 {sent.length} 封</p>
          </div>
          <button
            onClick={() => generateMut.mutate()}
            disabled={generateMut.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-[#E85D04] text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition disabled:opacity-50"
          >
            <RefreshCw size={14} className={generateMut.isPending ? 'animate-spin' : ''} />
            產生新草稿
          </button>
        </div>

        {generateMut.isSuccess && (
          <div className="mb-4 flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
            <CheckCircle size={16} /> 新電子報草稿已產生，請至下方審閱後發送。
          </div>
        )}

        {/* Drafts */}
        {drafts.length > 0 && (
          <div className="mb-8">
            <h2 className="text-sm font-black uppercase tracking-wide text-gray-500 mb-3">待處理草稿</h2>
            <div className="space-y-3">
              {drafts.map(nl => (
                <div key={nl.id} className="bg-white rounded-lg border-2 border-amber-200 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <StatusBadge nl={nl} />
                        <span className="text-xs text-gray-400">
                          {nl.generated_at ? new Date(nl.generated_at).toLocaleString('zh-TW') : '—'}
                        </span>
                      </div>
                      <p className="font-semibold text-gray-900 line-clamp-1">{nl.subject || nl.title || '每週精選電子報'}</p>
                      <p className="text-xs text-gray-400 line-clamp-2 mt-1">{(nl.content || '').slice(0, 120)}…</p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <button onClick={() => setPreview(nl)} className="flex items-center gap-1 px-3 py-1.5 text-xs border border-gray-200 rounded-lg hover:bg-gray-50 font-medium">
                        <Eye size={12} />預覽
                      </button>
                      <button onClick={() => setEditing(nl)} className="flex items-center gap-1 px-3 py-1.5 text-xs border border-gray-200 rounded-lg hover:bg-gray-50 font-medium">
                        <Pencil size={12} />編輯
                      </button>
                      <button onClick={() => setSending(nl)} className="flex items-center gap-1 px-3 py-1.5 text-xs bg-[#E85D04] text-white rounded-lg font-bold hover:bg-orange-600">
                        <Send size={12} />發送
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sent history */}
        <div>
          <h2 className="text-sm font-black uppercase tracking-wide text-gray-500 mb-3">發送歷史</h2>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase">主旨</th>
                  <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden md:table-cell">發送時間</th>
                  <th className="text-center px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden lg:table-cell">開信率</th>
                  <th className="text-center px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden lg:table-cell">點擊率</th>
                  <th className="text-center px-4 py-3 font-bold text-gray-500 text-xs uppercase">狀態</th>
                  <th className="text-right px-4 py-3 font-bold text-gray-500 text-xs uppercase">操作</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-400">載入中…</td></tr>
                ) : sent.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-400">尚無發送記錄</td></tr>
                ) : sent.map(nl => (
                  <tr key={nl.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-semibold text-gray-900 line-clamp-1">{nl.subject || nl.title || '每週精選電子報'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs hidden md:table-cell">
                      {nl.sent_at ? new Date(nl.sent_at).toLocaleString('zh-TW') : '—'}
                    </td>
                    <td className="px-4 py-3 text-center hidden lg:table-cell">
                      <span className="text-gray-700 font-semibold">{nl.open_rate != null ? `${(nl.open_rate * 100).toFixed(0)}%` : '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-center hidden lg:table-cell">
                      <span className="text-gray-700 font-semibold">{nl.click_rate != null ? `${(nl.click_rate * 100).toFixed(0)}%` : '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-center"><StatusBadge nl={nl} /></td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setPreview(nl)} className="text-gray-400 hover:text-[#1B3A5C] p-1">
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
