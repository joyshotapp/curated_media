import { redirect } from 'next/navigation'

export default async function LegacyArticleRedirectPage({ params }) {
  const { id } = await params
  redirect(`/articles/${id}`)
}
