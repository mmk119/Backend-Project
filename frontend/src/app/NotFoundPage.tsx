import { Link } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { Sheet } from '../components/Sheet'

export default function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <Sheet padded>
        <p>
          This address doesn't match any page. <Link to="/dashboard">Go to the dashboard</Link>
        </p>
      </Sheet>
    </>
  )
}
