import LoginForm from '@/components/admin/LoginForm'

export const metadata = { title: 'Admin sign in', robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return (
    <div className="flex min-h-screen flex-1 items-center justify-center px-4">
      <LoginForm error={error} />
    </div>
  )
}
