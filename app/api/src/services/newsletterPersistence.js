export function toNewsletterRow(newsletter = {}, now = new Date().toISOString()) {
  return {
    id: newsletter.id,
    user_id: newsletter.user_id,
    proposal_id: newsletter.proposal_id ?? null,
    subject: newsletter.subject ?? null,
    content: newsletter.content ?? "",
    generated_by: newsletter.generated_by ?? null,
    status: newsletter.status ?? "draft",
    review_result: newsletter.review_result ?? null,
    manual_check: newsletter.manual_check ?? null,
    generated_at: newsletter.generated_at ?? now,
    sent_at: newsletter.sent_at ?? null,
    open_rate: newsletter.open_rate ?? null,
    click_rate: newsletter.click_rate ?? null,
    updated_at: newsletter.updated_at ?? newsletter.generated_at ?? now,
  };
}

export function toNewsletterPatch(patch = {}, now = new Date().toISOString()) {
  const dbPatch = {
    proposal_id: patch.proposal_id,
    subject: patch.subject,
    content: patch.content,
    generated_by: patch.generated_by,
    status: patch.status,
    review_result: patch.review_result,
    manual_check: patch.manual_check,
    sent_at: patch.sent_at,
    open_rate: patch.open_rate,
    click_rate: patch.click_rate,
    updated_at: patch.updated_at ?? now,
  };

  Object.keys(dbPatch).forEach((key) => dbPatch[key] === undefined && delete dbPatch[key]);
  return dbPatch;
}
