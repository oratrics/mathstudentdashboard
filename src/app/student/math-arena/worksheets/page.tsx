import { getAuthUser } from '@/lib/auth'
import WorksheetsClient from './WorksheetsClient'

export default async function StudentWorksheetsPage() {
  const user = await getAuthUser()
  return <WorksheetsClient studentName={user?.name || 'Student'} />
}
