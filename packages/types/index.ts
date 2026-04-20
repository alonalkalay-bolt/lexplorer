// ── Regulation data types ─────────────────────────────────────────────────────

export type RegulationId = 'gdpr' | 'ai-act' | 'dora' | 'nis2' | 'cra'

export interface RegulationMeta {
  id: RegulationId
  shortName: string
  fullName: string
  number: string
  type: 'regulation' | 'directive'
  publicationDate: string
  applicationDate: string
  ojReference: string
  sourceUrl: string
  totalArticles: number
  totalRecitals: number
  totalChapters: number
  color: string        // Tailwind bg color class for UI theming
  icon: string         // emoji or lucide icon name
}

export interface SubPoint {
  id: string
  label: string        // '(i)', '(ii)', etc.
  text: string
}

export interface Point {
  id: string
  label: string        // '(a)', '(b)', etc.
  text: string
  subPoints: SubPoint[]
}

export interface Paragraph {
  id: string
  number: number
  text: string
  points: Point[]
}

export interface Article {
  id: string           // e.g. 'article-6'
  number: number
  title: string
  chapterId: string
  sectionId?: string
  paragraphs: Paragraph[]
  recitalRefs: number[]   // recital numbers semantically linked to this article
}

export interface Recital {
  id: string           // e.g. 'recital-42'
  number: number
  text: string
  articleRefs: number[]  // article numbers referenced in this recital
}

export interface Section {
  id: string
  title: string
  articles: Article[]
}

export interface Chapter {
  id: string
  number: number
  romanNumeral: string
  title: string
  sections: Section[]
}

export interface Definition {
  id: string
  number: number
  term: string
  text: string
}

export interface Annex {
  id: string
  title: string
  content: string
}

export interface RegulationData {
  metadata: RegulationMeta
  chapters: Chapter[]
  recitals: Recital[]
  definitions: Definition[]
  annexes: Annex[]
  // flat lookup maps (built by parser for fast access)
  articleMap: Record<number, Article>
  recitalMap: Record<number, Recital>
}

// ── User & auth types ─────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  name: string
  avatarUrl?: string
  orgDomain: string    // extracted from email
  createdAt: string
}

// ── Annotation types ──────────────────────────────────────────────────────────

export type HighlightColor = 'amber' | 'coral' | 'violet' | 'mint' | 'sky' | 'peach' | 'rose' | 'lime'

export type AnnotationType = 'highlight' | 'bookmark' | 'note'

export type AnnotationVisibility = 'personal' | 'org'

export interface Annotation {
  id: string
  userId: string
  orgDomain: string
  visibility: AnnotationVisibility
  regulationId: RegulationId
  targetType: 'article' | 'recital' | 'annex'
  targetId: string     // e.g. 'article-6'
  targetNumber: number
  type: AnnotationType
  color?: HighlightColor
  selectedText?: string         // text that was highlighted
  noteContent?: string          // rich text JSON (TipTap)
  labels: string[]
  createdAt: string
  updatedAt: string
}

// ── Enterprise types ──────────────────────────────────────────────────────────

export type ComplianceStatus = 'not-started' | 'in-progress' | 'gap' | 'compliant'

export interface ComplianceRecord {
  id: string
  orgDomain: string
  regulationId: RegulationId
  articleId: string
  status: ComplianceStatus
  notes?: string
  assigneeId?: string
  dueDate?: string
  updatedAt: string
}

export interface ActionItem {
  id: string
  orgDomain: string
  annotationId?: string
  complianceRecordId?: string
  title: string
  description?: string
  assigneeId?: string
  dueDate?: string
  status: 'open' | 'in-progress' | 'done'
  externalRef?: string    // Jira issue key, Linear ID, etc.
  createdAt: string
}

// ── Search types ──────────────────────────────────────────────────────────────

export interface SearchResult {
  regulationId: RegulationId
  targetType: 'article' | 'recital' | 'definition'
  targetId: string
  number: number
  title?: string
  snippet: string
  score: number
}

// ── AI chat types ─────────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

export interface ChatSession {
  id: string
  userId: string
  regulationId: RegulationId
  articleId?: string
  messages: ChatMessage[]
  createdAt: string
}
