import {
  Bell, BookOpen, CalendarDays, ChevronRight, HandHeart, Home, LayoutGrid, MapPin, Megaphone, Music, Settings,
  Star, User, Users, type LucideIcon,
} from 'lucide-react'

/** Ícones referenciados por nome (dados do tenant, ex.: ministry.icon). */
const MAP: Record<string, LucideIcon> = {
  music: Music,
  'book-open': BookOpen,
  'hand-heart': HandHeart,
  users: Users,
  home: Home,
  calendar: CalendarDays,
  star: Star,
  user: User,
  bell: Bell,
  map: MapPin,
  megaphone: Megaphone,
  grid: LayoutGrid,
  settings: Settings,
  chevron: ChevronRight,
}

export function Icon({ name, size = 20, className, strokeWidth = 2.25 }: { name: string; size?: number; className?: string; strokeWidth?: number }) {
  const C = MAP[name] ?? Users
  return <C size={size} className={className} strokeWidth={strokeWidth} aria-hidden />
}
