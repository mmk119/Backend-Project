// Placeholder: Rana builds this page
import { useAuth } from '../../auth/AuthContext'
import { PageHeader } from '../../components/PageHeader'
import { Placeholder } from '../../components/Placeholder'

export default function DashboardPage() {
  const { user } = useAuth()

  return (
    <>
      <PageHeader title="Dashboard" description={user ? `You're logged in as ${user.role}.` : undefined} />
      <Placeholder owner="Rana" />
    </>
  )
}
