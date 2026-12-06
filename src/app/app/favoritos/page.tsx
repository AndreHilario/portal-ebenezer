import { redirect } from 'next/navigation'

// Favoritos viraram o filtro "Destacadas" em Minhas escalas.
export default function FavoritesPage() {
  redirect('/app/agenda?f=destacadas')
}
