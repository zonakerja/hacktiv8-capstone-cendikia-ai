export interface RagSource {
  documentTitle: string;
  snippet: string;
  similarity: number;
}

export interface AttachmentMeta {
  name: string;
  mimeType: string;
}

export interface AttachmentPayload extends AttachmentMeta {
  data: string; // base64 tanpa prefix data URL
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: RagSource[] | null;
  attachments?: AttachmentMeta[] | null;
  createdAt?: string;
  streaming?: boolean;
}

export interface ConversationSummary {
  id: string;
  title: string;
  mode?: 'chat' | 'notebook' | string;
  languageStyle: string;
  eduLevel: string;
  updatedAt: string;
  _count?: { messages: number };
}

export interface ConversationDetail extends ConversationSummary {
  messages: Message[];
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  filename: string;
  status: 'processing' | 'ready' | 'failed';
  chunkCount: number;
  createdAt: string;
}

export interface ChatSettings {
  languageStyle: 'santai' | 'formal';
  eduLevel: 'umum' | 'sd' | 'smp' | 'sma' | 'kuliah';
}

export type StreamEvent =
  | { type: 'sources'; sources: RagSource[] }
  | { type: 'chunk'; text: string }
  | { type: 'done'; messageId: string; title?: string }
  | { type: 'error'; text: string };

// ---------- Settings ----------

export interface ApiKeyStatus {
  hasKey: boolean;
  masked: string | null;
}

// ---------- Learning Manager ----------

export interface CourseSchedule {
  id?: string;
  dayOfWeek: number; // 1 = Senin ... 7 = Minggu
  startTime: string;
  endTime: string;
  type: 'kuliah' | 'praktikum' | string;
}

export interface GradeComponentData {
  id?: string;
  name: string;
  weight: number;
  source: 'manual' | 'kehadiran' | 'tugas' | 'praktikum' | 'ujian' | string;
  score?: number | null;
}

export interface Course {
  id: string;
  name: string;
  code?: string | null;
  sks: number;
  lecturer?: string | null;
  room?: string | null;
  color: string;
  enrollmentId?: string | null;
  enrollment?: { id: string; institution: string; level: string } | null;
  schedules: CourseSchedule[];
  components: GradeComponentData[];
  _count?: { tasks: number; attendances: number; materials: number };
}

// ---------- Profil & jenjang ----------

export interface StudentProfile {
  userId: string;
  fullName?: string | null;
  phone?: string | null;
  birthDate?: string | null;
  bio?: string | null;
}

export interface Enrollment {
  id: string;
  institution: string;
  level: string;
  major?: string | null;
  studentNumber?: string | null;
  startYear?: number | null;
  endYear?: number | null;
  status: string;
  isCurrent: boolean;
  _count?: { courses: number; activities: number };
}

// ---------- Aktivitas non-akademik ----------

export interface Activity {
  id: string;
  name: string;
  category: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location?: string | null;
  color: string;
  notes?: string | null;
  enrollmentId?: string | null;
}

// ---------- Skala nilai ----------

export interface GradeScaleItem {
  letter: string;
  min: number;
  point: number;
}

export interface GradeScaleData {
  scale: GradeScaleItem[];
  isCustom: boolean;
  defaultScale: GradeScaleItem[];
}

export interface CourseRef {
  id: string;
  name: string;
  color: string;
}

export interface LearningTask {
  id: string;
  title: string;
  description?: string | null;
  type: string;
  dueDate: string;
  status: 'pending' | 'selesai' | string;
  score?: number | null;
  courseId?: string | null;
  course?: CourseRef | null;
}

export interface AttendanceRecord {
  id: string;
  courseId: string;
  date: string;
  status: 'hadir' | 'izin' | 'sakit' | 'alpa' | string;
  note?: string | null;
  course?: CourseRef;
}

export interface MaterialData {
  id: string;
  title: string;
  content: string;
  summary?: string | null;
  courseId?: string | null;
  course?: CourseRef | null;
  category?: string | null;
  updatedAt: string;
}

export interface ComputedComponent {
  id: string;
  name: string;
  weight: number;
  source: string;
  score: number | null;
  auto: boolean;
}

export interface CourseGpa {
  id: string;
  name: string;
  code: string | null;
  sks: number;
  color: string;
  attendanceRate: number | null;
  components: ComputedComponent[];
  totalWeight: number;
  finalScore: number | null;
  letter: string | null;
  point: number | null;
}

export interface GpaData {
  ipk: number | null;
  totalSks: number;
  gradedSks: number;
  courses: CourseGpa[];
  scale: { min: number; letter: string; point: number }[];
}

export interface DashboardData {
  todaySchedule: (CourseSchedule & {
    course: CourseRef & { room?: string | null; lecturer?: string | null };
  })[];
  todayActivities: Activity[];
  upcomingTasks: LearningTask[];
  stats: {
    pendingTasks: number;
    overdueTasks: number;
    attendanceRate: number | null;
    ipk: number | null;
  };
}
