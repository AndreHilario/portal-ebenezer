import { redirect } from 'next/navigation'

// Notificações agora ficam dentro da aba "Avisos".
export default function NotificationsPage() {
  redirect('/app/avisos')
}
