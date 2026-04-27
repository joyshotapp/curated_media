'use client'

/**
 * ArticleReviewModal — 文章審稿彈窗（共用）
 *
 * 供 AdminInbox 與 AdminStoryPipeline 共同使用。
 * 顯示 AI 撰稿全文、事實核查、品質審查，並提供核准/退回按鈕。
 */
import React from 'react'
import { articles } from '@/api/client'
import {
  BookOpen, ExternalLink, ShieldCheck, ShieldAlert, AlertTriangle, X,
  Wand2, TrendingUp, Globe, MessageSquare, Loader2, ChevronDown, ChevronUp,
  CheckCircle, XCircle,
} from 'lucide-react'

// ── Score bar ─────────────────────────────────────────────────────────────────

function ScoreBar({ label, score, icon: Icon, color }) {
  const pct = Math.round((score / 10) * 100)
  const colorMap = {
    blue: 'bg-blue-500',
    emerald: 'bg-emerald-500',
    orange: 'bg-orange-500',
    violet: 'bg-violet-500',
  }
  return (
    <div className="flex items-center gap-2">
      <Icon size={12} className="text-gray-400 flex-shrink-0" />
      <span className="text-[11px] text-gray-500 w-20 flex-shrink-0">{label}</span>
      <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${colorMap[color] || 'bg-gray-400'} ${score < 6 ? 'opacity-70' : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`text-[11px] font-bold w-6 text-right flex-shrink-0 ${score >= 8 ? 'text-emerald-600' : score >= 6 ? 'text-amber-600' : 'text-red-500'}`}>
        {score}
      </span>
    </div>
  )
}

// ── Main modal ────────────────────────────────────────────────────────────────

export default function ArticleReviewModal({ article: initialArticle, onApprove, onReject, onClose }) {
  const [article, setArticle] = React.useState(initialArticle)
  const [reviewLoading, setReviewLoading] = React.useState(false)
  const [reviewError, setReviewError] = React.useState(null)
  const [editorialExpanded, setEditorialExpanded] = React.useState(true)

  const factCheck = article.fact_check_result || null
  const hasIssues = factCheck && (
    factCheck.flags?.length > 0 ||
    factCheck.verdict === 'fail' ||
    factCheck.verdict === 'warning' ||
    factCheck.status === 'fail' ||
    (factCheck.issues || []).some(i => i.severity === 'error')
  )
  const editorialReview = article.editorial_review || null

  async function requestEditorialReview() {
    setReviewLoading(true)
    setReviewError(null)
    try {
      const res = await articles.editorialReview(article.id)
      setArticle(prev => ({ ...prev, editorial_review: res.editorial_review }))
      setEditorialExpanded(true)
    } catch (err) {
      setReviewError(err?.response?.data?.error || err?.message || '審查失敗，請稍後再試')
    } finally {
      setReviewLoading(false)
    }
  }

  const topicsArr = Array.isArray(article.topics)
    ? article.topics
    : typeof article.topics === 'string'
      ? article.topics.split(',').map(t => t.trim()).filter(Boolean)
      : []

  const draftText = article.full_text || ''
  const hasDraft = draftText.trim().length > 0

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl my-6 flex flex-col" style={{ maxHeight: 'calc(100vh - 3rem)' }}>

        {/* Header */}
        <div className="flex items-start gap-3 p-5 border-b flex-shrink-0">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[10px] font-bold tracking-wide uppercase px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded">待核准</span>
              {hasIssues && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded flex items-center gap-1">
                  <AlertTriangle size={9} /> 事實核查有旗標
                </span>
              )}
              {factCheck && !hasIssues && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded flex items-center gap-1">
                  <ShieldCheck size={9} /> 核查通過
                </span>
              )}
            </div>
            <h2 className="font-bold text-[16px] leading-snug text-gray-900">{article.title}</h2>
            {article.subtitle && (
              <p className="text-[13px] text-gray-500 mt-1">{article.subtitle}</p>
            )}
            {topicsArr.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {topicsArr.slice(0, 5).map(t => (
                  <span key={t} className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{t}</span>
                ))}
              </div>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 flex-shrink-0 mt-1">
            <X size={18} />
          </button>
        </div>

        {/* Body: scrollable */}
        <div className="overflow-y-auto flex-1 p-5 space-y-5">

          {/* Deck / key points */}
          {(article.deck || (Array.isArray(article.key_points) && article.key_points.length > 0)) && (
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
              {article.deck && (
                <p className="text-[13px] font-semibold text-blue-900 leading-relaxed mb-2">{article.deck}</p>
              )}
              {Array.isArray(article.key_points) && article.key_points.length > 0 && (
                <ul className="space-y-1">
                  {article.key_points.map((pt, i) => (
                    <li key={i} className="flex gap-2 text-[12.5px] text-blue-800">
                      <span className="text-blue-400 flex-shrink-0 mt-0.5">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Full article draft */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <BookOpen size={13} className="text-gray-400" />
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">AI 撰稿全文</span>
            </div>
            {hasDraft ? (
              <div className="text-[13.5px] text-gray-800 leading-relaxed space-y-3 bg-gray-50 rounded-lg p-4 border border-gray-100">
                {draftText.split('\n').map((line, i) => {
                  if (line.startsWith('## ')) {
                    return <h3 key={i} className="font-bold text-[14px] text-gray-900 mt-4 first:mt-0 border-b border-gray-200 pb-1">{line.replace('## ', '')}</h3>
                  }
                  if (line.startsWith('### ')) {
                    return <h4 key={i} className="font-semibold text-[13px] text-gray-800 mt-2">{line.replace('### ', '')}</h4>
                  }
                  if (line.trim() === '') return null
                  return <p key={i}>{line}</p>
                })}
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-[12.5px] text-amber-800">
                尚未完成中文撰稿。請先到「AI 編輯室」觸發撰稿員，確認中文草稿完成後再核准。
              </div>
            )}
          </div>

          {/* Fact check result */}
          {factCheck && (
            <div className={`rounded-lg p-4 border text-[12.5px] ${hasIssues ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
              <div className="flex items-center gap-1.5 mb-2 font-semibold">
                {hasIssues
                  ? <><ShieldAlert size={13} className="text-amber-600" /><span className="text-amber-800">事實核查：有待確認項目</span></>
                  : <><ShieldCheck size={13} className="text-emerald-600" /><span className="text-emerald-800">事實核查：通過</span></>
                }
              </div>
              {factCheck.summary && <p className={hasIssues ? 'text-amber-700' : 'text-emerald-700'}>{factCheck.summary}</p>}
              {factCheck.flags?.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {factCheck.flags.map((f, i) => (
                    <li key={i} className="flex gap-1.5 text-amber-700">
                      <AlertTriangle size={11} className="flex-shrink-0 mt-0.5" />
                      <span>{typeof f === 'string' ? f : f.issue || JSON.stringify(f)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Editorial quality review */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div
              className="flex items-center justify-between px-4 py-3 bg-gray-50 cursor-pointer"
              onClick={() => setEditorialExpanded(e => !e)}
            >
              <div className="flex items-center gap-2">
                <Wand2 size={13} className="text-violet-500" />
                <span className="text-[12px] font-bold text-gray-700">AI 編輯品質審查</span>
                {editorialReview?.verdict === 'pass' && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded">通過</span>
                )}
                {editorialReview?.verdict === 'revision_needed' && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded">建議修改</span>
                )}
                {editorialReview?.verdict === 'major_revision' && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-red-100 text-red-700 rounded">需大幅修改</span>
                )}
                {!editorialReview && (
                  <span className="text-[10px] text-gray-400">尚未審查</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!editorialReview && (
                  <button
                    onClick={(e) => { e.stopPropagation(); requestEditorialReview() }}
                    disabled={reviewLoading || !hasDraft}
                    className="flex items-center gap-1 text-[11px] font-semibold text-violet-600 hover:text-violet-800 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {reviewLoading
                      ? <><Loader2 size={11} className="animate-spin" />審查中…</>
                      : <><Wand2 size={11} />送交 DeepSeek 審查</>
                    }
                  </button>
                )}
                {editorialReview && (
                  <button
                    onClick={(e) => { e.stopPropagation(); requestEditorialReview() }}
                    disabled={reviewLoading}
                    className="text-[10px] text-gray-400 hover:text-gray-600 disabled:opacity-40"
                  >
                    {reviewLoading ? <Loader2 size={10} className="animate-spin" /> : '重新審查'}
                  </button>
                )}
                {editorialExpanded ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
              </div>
            </div>

            {editorialExpanded && (
              <div className="p-4 space-y-4">
                {reviewError && (
                  <div className="text-[12px] text-red-600 bg-red-50 rounded p-2">{reviewError}</div>
                )}

                {!editorialReview && !reviewLoading && (
                  <div className="text-center py-4">
                    <p className="text-[12.5px] text-gray-500 mb-3">
                      讓 DeepSeek V4 Flash 從編輯角度審查這篇文章，評估可讀性、邏輯通順、台灣角度與用語自然度。
                    </p>
                    <button
                      onClick={requestEditorialReview}
                      disabled={reviewLoading || !hasDraft}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 text-white text-[12px] font-semibold rounded-lg hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Wand2 size={13} />
                      開始品質審查
                    </button>
                    {!hasDraft && <p className="text-[11px] text-gray-400 mt-2">需先完成撰稿才能審查</p>}
                  </div>
                )}

                {reviewLoading && (
                  <div className="flex items-center justify-center gap-2 py-6 text-[12.5px] text-gray-500">
                    <Loader2 size={16} className="animate-spin text-violet-500" />
                    DeepSeek 正在審查文章品質，約需 10-20 秒…
                  </div>
                )}

                {editorialReview && !reviewLoading && editorialReview.status === 'done' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <ScoreBar label="可讀性"   score={editorialReview.scores?.readability     || 0} icon={BookOpen}      color="blue" />
                      <ScoreBar label="邏輯通順" score={editorialReview.scores?.logic_flow      || 0} icon={TrendingUp}    color="emerald" />
                      <ScoreBar label="台灣角度" score={editorialReview.scores?.taiwan_angle    || 0} icon={Globe}         color="orange" />
                      <ScoreBar label="用語自然" score={editorialReview.scores?.natural_language|| 0} icon={MessageSquare} color="violet" />
                      <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                        <span className="text-[11px] font-bold text-gray-600">整體分數</span>
                        <span className={`text-[15px] font-black ${editorialReview.overall_score >= 8 ? 'text-emerald-600' : editorialReview.overall_score >= 6 ? 'text-amber-600' : 'text-red-500'}`}>
                          {editorialReview.overall_score} <span className="text-[11px] font-normal text-gray-400">/ 10</span>
                        </span>
                      </div>
                    </div>

                    {editorialReview.verdict_reason && (
                      <p className="text-[12px] text-gray-600 italic border-l-2 border-violet-300 pl-3">
                        {editorialReview.verdict_reason}
                      </p>
                    )}

                    {editorialReview.taiwan_angle_note && (
                      <div className="bg-orange-50 border border-orange-100 rounded p-3 text-[12px] text-orange-800">
                        <span className="font-semibold">台灣角度說明：</span>{editorialReview.taiwan_angle_note}
                      </div>
                    )}

                    {editorialReview.strengths?.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-gray-500 mb-1.5">做得好的地方</p>
                        <ul className="space-y-1">
                          {editorialReview.strengths.map((s, i) => (
                            <li key={i} className="flex gap-1.5 text-[12px] text-emerald-700">
                              <CheckCircle size={11} className="flex-shrink-0 mt-0.5 text-emerald-500" />
                              {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {editorialReview.suggestions?.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-gray-500 mb-1.5">具體改寫建議</p>
                        <div className="space-y-2">
                          {editorialReview.suggestions.map((sug, i) => (
                            <div key={i} className="bg-amber-50 border border-amber-100 rounded p-3 text-[12px]">
                              <p className="font-semibold text-amber-800 mb-0.5">⚑ {sug.issue}</p>
                              <p className="text-amber-700">{sug.suggestion}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <p className="text-[10px] text-gray-400 text-right">
                      DeepSeek V4 Flash · {new Date(editorialReview.reviewed_at).toLocaleString('zh-TW')}
                    </p>
                  </div>
                )}

                {editorialReview && editorialReview.status === 'error' && (
                  <p className="text-[12px] text-red-600">{editorialReview.message}</p>
                )}
                {editorialReview && editorialReview.status === 'skipped' && (
                  <p className="text-[12px] text-gray-500">{editorialReview.message}</p>
                )}
              </div>
            )}
          </div>

          {/* Original source link */}
          {article.url && (
            <div className="flex items-center gap-2 text-[12px] text-gray-400 pt-1 border-t border-gray-100">
              <ExternalLink size={11} />
              <span>原始來源（核對數字用）：</span>
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline truncate max-w-[360px]"
              >
                {article.url}
              </a>
            </div>
          )}
        </div>

        {/* Footer: decision buttons */}
        <div className="border-t border-gray-100 flex divide-x divide-gray-100 flex-shrink-0">
          <button
            onClick={() => { onApprove(article.id); onClose() }}
            disabled={!hasDraft}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 text-[13px] font-semibold text-emerald-600 hover:bg-emerald-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <CheckCircle size={15} />
            核准發布
          </button>
          <button
            onClick={() => { onReject(article.id); onClose() }}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 text-[13px] font-semibold text-red-500 hover:bg-red-50 transition-colors"
          >
            <XCircle size={15} />
            退回修改
          </button>
        </div>
      </div>
    </div>
  )
}
