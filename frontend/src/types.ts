export interface RagSource {
  documentTitle: string;
  snippet: string;
  similarity: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: RagSource[] | null;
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
  schedules: CourseSchedule[];
  components: GradeComponentData[];
  _count?: { tasks: number; attendances: number; materials: number };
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
  upcomingTasks: LearningTask[];
  stats: {
    pendingTasks: number;
    overdueTasks: number;
    attendanceRate: number | null;
    ipk: number | null;
  };
}
