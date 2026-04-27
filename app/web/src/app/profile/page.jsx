import Profile from '@/features/pages/Profile'

export const metadata = {
  title: '個人設定 | Curated Media',
  description: '設定你的產業背景、主題偏好與電子報目標，讓 Curated Media 提供更精準的閱讀體驗。',
  robots: {
    index: false,
    follow: false,
  },
}

export default function ProfilePage() {
  return <Profile />
}
