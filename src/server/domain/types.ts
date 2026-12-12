/** Tipos de domínio, compartilhados entre services, adaptadores e UI. */

export type ID = string
/** Data local (sem fuso), formato YYYY-MM-DD. */
export type LocalDate = string

/**
 * Compromisso fixo da igreja (culto, EBD, estudo…). Sem `repeat`, é toda semana.
 * - `monthly`: a n-ésima ocorrência do dia no mês (`nth` 1–5; -1 = a última).
 * - `monthly-five`: a n-ésima ocorrência, mas só nos meses que têm 5 desse dia.
 * Um compromisso mensal no mesmo dia e horário de um semanal o substitui naquela data
 * (ex.: culto de ceia às 9h no lugar da EBD das 9h).
 */
export type ServiceRepeat = 'weekly' | 'monthly' | 'monthly-five'
export type ServiceTime = {
  label: string
  weekday: number
  time: string
  repeat?: ServiceRepeat
  nth?: number
  /** Observação curta para o visitante ("Na igreja", "EBD logo após o culto"). */
  note?: string
  /** Tema atual (ex.: série do estudo bíblico), editável em Admin › Site. */
  topic?: string
}

/** Direção visual (docs/09-design-system.md §2). Só "memorial" está implementada. */
export type VisualDirection = 'memorial'

export type TenantTheme = {
  /** Cor da marca (âncora da escala verde). */
  primary: string
  /** Destaque/celebração (ocre). */
  accent: string
  /** Alertas gentis (terracota). */
  alert: string
  /** Matiz dos neutros quentes (OKLCH, ~80 = areia). */
  neutralHue: number
  direction: VisualDirection
  /** Lista curada; hoje só Literata (títulos) + Atkinson Hyperlegible Next (texto). */
  fontHeading: 'literata'
  texture: 'none' | 'stone'
  watermark: 'stones' | 'none'
  logoUrl: string
  bannerUrl: string
}

/** Versículo/lema exibido no header de todas as telas (tenant_mottos). */
export type TenantMotto = {
  enabled: boolean
  text: string
  reference: string
  referenceShort: string
  /** Leitura por extenso para leitor de tela ("Primeiro Samuel, capítulo 7, versículo 12"). */
  referenceSpoken: string
  bibleVersion?: string
  showInExports: boolean
  showOnLogin: boolean
}

export type TextScale = 1 | 1.15 | 1.3

/** Preferências de acessibilidade da pessoa (profile_preferences). */
export type PersonPreferences = {
  textScale: TextScale
  highContrast: boolean
  reduceMotion: boolean
  reduceTransparency: boolean
}

export type TenantSettings = {
  about: string
  address: string
  mapsQuery: string
  phone: string
  whatsapp: string
  email: string
  socials: { instagram?: string; facebook?: string; youtube?: string; spotify?: string }
  serviceTimes: ServiceTime[]
  /** Horários usados para lembretes e .ics, por período da escala. */
  periodTimes: { morning: string; night: string }
  /** Para quem vem pela primeira vez: foto da fachada e como reconhecer a igreja na rua. */
  arrival?: TenantArrival
}

export type TenantArrival = {
  photoUrl: string
  /** Descrição da foto para leitor de tela (o que se vê na fachada). */
  photoAlt: string
  /** Pontos de referência, na ordem em que a pessoa vai notar chegando. */
  landmarks: string[]
}

export type Tenant = {
  id: ID
  slug: string
  name: string
  shortName: string
  timezone: string
  theme: TenantTheme
  motto: TenantMotto
  settings: TenantSettings
  createdAt: string
}

export type PersonStatus = 'active' | 'inactive'

export type Person = {
  id: ID
  tenantId: ID
  name: string
  email?: string
  phone?: string
  passwordHash?: string
  inviteToken?: string
  icsToken: string
  status: PersonStatus
  reminders: { dayBefore: boolean; hoursBefore: boolean }
  /** Preferência de aparência salva na conta (aplicada ao entrar). */
  appearance?: 'light' | 'dark' | 'system'
  /** Tamanho do texto e acessibilidade (seguem a pessoa em qualquer aparelho). */
  preferences?: PersonPreferences
  createdAt: string
}

export type Role = 'church_admin' | 'ministry_leader'

export type RoleAssignment = {
  id: ID
  tenantId: ID
  personId: ID
  role: Role
  /** Obrigatório para ministry_leader. */
  ministryId?: ID
}

export type ColumnMode = 'sundays' | 'weeks'
export type Period = 'morning' | 'night' | 'week' | 'day'

export type RowDef = {
  id: ID
  label: string
  kind: 'person' | 'text'
  qty: number
  functionId?: ID
  categoryId?: ID
  period: Period
  /** Cor de fundo da linha (vem do dado, nunca do código). */
  color?: string
  /** Permite convidado (nome livre) em vez de pessoa cadastrada. */
  allowsGuests?: boolean
}

export type Ministry = {
  id: ID
  tenantId: ID
  name: string
  slug: string
  color: string
  icon: string
  description: string
  columnMode: ColumnMode
  sort: number
  /** Modelo de linhas usado ao criar uma escala nova. */
  rowTemplate: RowDef[]
  /** Espaço do ministério (só para quem serve nele): links de apoio e repertório. */
  space?: MinistrySpace
}

export type SpaceResource = { id: ID; label: string; url: string; kind: 'drive-folder' | 'link' }

export type MinistrySpace = {
  enabled: boolean
  resources: SpaceResource[]
  /** Mostra repertório/setlist (cruza as linhas de texto da escala com o catálogo de músicas). */
  repertoire: boolean
}

/** Música do repertório de um ministério (catálogo). */
export type Song = {
  id: ID
  tenantId: ID
  ministryId: ID
  title: string
  /** Número no hinário (ex.: "239"), quando houver. */
  number?: string
  artist?: string
  /** Tom usado na igreja (ex.: "G", "Bb", "F#m"). */
  key?: string
  bpm?: number
  /** Outros nomes pelos quais a música aparece na escala. */
  aliases?: string[]
  tags: string[]
  links: { youtube?: string; spotify?: string; audio?: string; cifra?: string; letra?: string }
  notes?: string
  /** Cifra em texto (acordes em cima da letra ou entre colchetes); o app transpõe para `key`. */
  chords?: string
  /** Tom em que a cifra acima foi escrita (se faltar, usa o primeiro acorde). */
  chordsKey?: string
}

/** Sugestão de música feita por quem serve no ministério, para o líder avaliar. */
export type SongSuggestion = {
  id: ID
  tenantId: ID
  ministryId: ID
  personId: ID
  /** Música do catálogo, quando a pessoa escolheu uma. */
  songId?: ID
  title: string
  link?: string
  /** Para qual culto (coluna da escala), ou qualquer um. */
  forDate?: LocalDate
  note?: string
  status: 'new' | 'accepted' | 'declined'
  createdAt: string
}

/** Categoria/equipe dentro do ministério (ex.: Sala de EBD). */
export type Category = {
  id: ID
  tenantId: ID
  ministryId: ID
  name: string
  description: string
  /** Quantidade esperada de pessoas (ex.: 3 professores). */
  capacity?: number
  allowsGuests: boolean
  sort: number
  archived: boolean
}

export type MinistryFunction = { id: ID; tenantId: ID; ministryId: ID; name: string; sort: number }

/** Vínculo pessoa ↔ ministério (↔ categoria) ↔ funções. */
export type Link = {
  id: ID
  tenantId: ID
  personId: ID
  ministryId: ID
  categoryId?: ID
  functionIds: ID[]
}

export type Column = { id: ID; date: LocalDate; endDate?: LocalDate; note?: string }

export type Cell = {
  rowId: ID
  columnId: ID
  index: number
  personId?: ID
  /** Convidado ou texto livre (repertório). */
  text?: string
}

export type ScheduleStatus = 'draft' | 'published'

export type Schedule = {
  id: ID
  tenantId: ID
  ministryId: ID
  /** YYYY-MM */
  month: string
  title: string
  status: ScheduleStatus
  columns: Column[]
  rows: RowDef[]
  cells: Cell[]
  notes: string
  publishedAt?: string
  updatedAt: string
}

export type Favorite = { id: ID; tenantId: ID; personId: ID; key: string }
export type ReminderToggle = { id: ID; tenantId: ID; personId: ID; key: string }

export type Notification = {
  id: ID
  tenantId: ID
  personId: ID
  title: string
  body: string
  href?: string
  createdAt: string
  readAt?: string
}

export type Announcement = {
  id: ID
  tenantId: ID
  title: string
  body: string
  audience: { type: 'all' } | { type: 'ministry'; ministryId: ID }
  isPublic: boolean
  pinned: boolean
  createdAt: string
  expiresAt?: LocalDate
}

export type ContactRequest = {
  id: ID
  tenantId: ID
  kind: 'contact' | 'prayer'
  name: string
  contact: string
  message: string
  isPrivate: boolean
  createdAt: string
  status: 'new' | 'done'
}

export type AuditEntry = {
  id: ID
  tenantId: ID
  actor: string
  action: string
  entity: string
  entityId: ID
  at: string
}

/** Tabelas com isolamento por tenant. */
export type Tables = {
  people: Person
  roles: RoleAssignment
  ministries: Ministry
  categories: Category
  functions: MinistryFunction
  links: Link
  schedules: Schedule
  favorites: Favorite
  reminderToggles: ReminderToggle
  notifications: Notification
  announcements: Announcement
  contactRequests: ContactRequest
  audit: AuditEntry
  songs: Song
  songSuggestions: SongSuggestion
}
export type TableName = keyof Tables
