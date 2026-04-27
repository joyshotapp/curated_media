export function formatNewsletterError(err) {
  const apiMessage = err?.response?.data?.message
  const apiErrorCode = err?.response?.data?.error
  const fallback = err?.message || '操作失敗'

  if (apiErrorCode === 'review_pass_required') {
    return '審查未通過，請先完成內容修正並重新審查後再發送。'
  }

  if (apiErrorCode === 'manual_check_failed') {
    return '手動核查未通過，請先完成核查清單再發送。'
  }

  return apiMessage || apiErrorCode || fallback
}
