import type {
  Activity,
  ApiKeyStatus,
  AttachmentPayload,
  AttendanceRecord,
  ChatSettings,
  ConversationDetail,
  ConversationSummary,
  Course,
  DashboardData,
  Enrollment,
  GpaData,
  GradeComponentData,
  GradeScaleData,
  GradeScaleItem,
  KnowledgeDocument,
  LearningTask,
  MaterialData,
  StreamEvent,
  StudentProfile,
} from './types';

function query(params: Record<string, string | undefined>): string {
  const entries = Object.entries(params).filter(([, v]) => v);
  if (entries.length === 0) return '';
  return `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(v as string)}`).join('&')}`;
}

const BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message;
    throw new Error(message ?? `Request gagal (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  // ---------- Chatbot ----------
  listConversations: (mode?: 'chat' | 'notebook') =>
    request<ConversationSummary[]>(
      `/conversations${mode ? `?mode=${mode}` : ''}`,
    ),

  getConversation: (id: string) =>
    request<ConversationDetail>(`/conversations/${id}`),

  createConversation: (
    settings: Partial<ChatSettings> & { mode?: 'chat' | 'notebook' },
  ) =>
    request<ConversationSummary>('/conversations', {
      method: 'POST',
      body: JSON.stringify(settings),
    }),

  updateConversation: (id: string, settings: Partial<ChatSettings>) =>
    request<ConversationSummary>(`/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(settings),
    }),

  deleteConversation: (id: string) =>
    request<{ deleted: boolean }>(`/conversations/${id}`, {
      method: 'DELETE',
    }),

  listDocuments: () => request<KnowledgeDocument[]>('/documents'),

  deleteDocument: (id: string) =>
    request<{ deleted: boolean }>(`/documents/${id}`, { method: 'DELETE' }),

  uploadDocument: async (file: File): Promise<KnowledgeDocument> => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${BASE}/documents/upload`, {
      method: 'POST',
      body: form,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.message ?? 'Upload gagal');
    }
    return res.json();
  },

  // ---------- Settings (Gemini API Key) ----------
  getApiKeyStatus: () => request<ApiKeyStatus>('/settings/api-key'),

  setApiKey: (apiKey: string) =>
    request<ApiKeyStatus>('/settings/api-key', {
      method: 'PUT',
      body: JSON.stringify({ apiKey }),
    }),

  removeApiKey: () =>
    request<ApiKeyStatus>('/settings/api-key', { method: 'DELETE' }),

  // ---------- Profil & jenjang ----------
  getProfile: () =>
    request<{ profile: StudentProfile | null; enrollments: Enrollment[] }>(
      '/profile',
    ),
  updateProfile: (data: Partial<StudentProfile>) =>
    request<StudentProfile>('/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  createEnrollment: (data: Partial<Enrollment>) =>
    request<Enrollment>('/profile/enrollments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateEnrollment: (id: string, data: Partial<Enrollment>) =>
    request<Enrollment>(`/profile/enrollments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteEnrollment: (id: string) =>
    request<{ deleted: boolean }>(`/profile/enrollments/${id}`, {
      method: 'DELETE',
    }),
  activateEnrollment: (id: string) =>
    request<Enrollment>(`/profile/enrollments/${id}/activate`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  // ---------- Skala nilai ----------
  getGradeScale: () => request<GradeScaleData>('/settings/grade-scale'),
  setGradeScale: (scale: GradeScaleItem[]) =>
    request<GradeScaleData>('/settings/grade-scale', {
      method: 'PUT',
      body: JSON.stringify({ scale }),
    }),
  resetGradeScale: () =>
    request<GradeScaleData>('/settings/grade-scale', { method: 'DELETE' }),

  // ---------- Learning Manager ----------
  getDashboard: (enrollmentId?: string) =>
    request<DashboardData>(`/learning/dashboard${query({ enrollmentId })}`),
  getGpa: (enrollmentId?: string) =>
    request<GpaData>(`/learning/gpa${query({ enrollmentId })}`),

  listActivities: (enrollmentId?: string) =>
    request<Activity[]>(`/learning/activities${query({ enrollmentId })}`),
  createActivity: (data: Partial<Activity>) =>
    request<Activity>('/learning/activities', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateActivity: (id: string, data: Partial<Activity>) =>
    request<Activity>(`/learning/activities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteActivity: (id: string) =>
    request<{ deleted: boolean }>(`/learning/activities/${id}`, {
      method: 'DELETE',
    }),

  listCourses: (enrollmentId?: string) =>
    request<Course[]>(`/learning/courses${query({ enrollmentId })}`),
  createCourse: (data: Partial<Course>) =>
    request<Course>('/learning/courses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCourse: (id: string, data: Partial<Course>) =>
    request<Course>(`/learning/courses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteCourse: (id: string) =>
    request<{ deleted: boolean }>(`/learning/courses/${id}`, {
      method: 'DELETE',
    }),
  setComponents: (courseId: string, components: GradeComponentData[]) =>
    request<GradeComponentData[]>(`/learning/courses/${courseId}/components`, {
      method: 'PUT',
      body: JSON.stringify({ components }),
    }),

  listTasks: () => request<LearningTask[]>('/learning/tasks'),
  createTask: (data: Partial<LearningTask>) =>
    request<LearningTask>('/learning/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateTask: (id: string, data: Partial<LearningTask>) =>
    request<LearningTask>(`/learning/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteTask: (id: string) =>
    request<{ deleted: boolean }>(`/learning/tasks/${id}`, {
      method: 'DELETE',
    }),

  listAttendance: (courseId?: string) =>
    request<AttendanceRecord[]>(
      `/learning/attendance${courseId ? `?courseId=${courseId}` : ''}`,
    ),
  upsertAttendance: (data: {
    courseId: string;
    date: string;
    status: string;
    note?: string;
  }) =>
    request<AttendanceRecord>('/learning/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteAttendance: (id: string) =>
    request<{ deleted: boolean }>(`/learning/attendance/${id}`, {
      method: 'DELETE',
    }),

  listMaterials: () => request<MaterialData[]>('/learning/materials'),
  createMaterial: (data: {
    title: string;
    content: string;
    courseId?: string;
    category?: string;
  }) =>
    request<MaterialData>('/learning/materials', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  uploadMaterial: async (
    file: File,
    options: { courseId?: string; category?: string } = {},
  ): Promise<MaterialData> => {
    const form = new FormData();
    form.append('file', file);
    if (options.courseId) form.append('courseId', options.courseId);
    if (options.category) form.append('category', options.category);
    const res = await fetch(`${BASE}/learning/materials/upload`, {
      method: 'POST',
      body: form,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.message ?? 'Upload gagal');
    }
    return res.json();
  },
  updateMaterial: (id: string, data: Partial<MaterialData>) =>
    request<MaterialData>(`/learning/materials/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteMaterial: (id: string) =>
    request<{ deleted: boolean }>(`/learning/materials/${id}`, {
      method: 'DELETE',
    }),
  enrichMaterial: (id: string, action: 'ringkas' | 'kuis' | 'flashcard') =>
    request<{ action: string; result: string }>(
      `/learning/materials/${id}/enrich`,
      { method: 'POST', body: JSON.stringify({ action }) },
    ),
  materialToKnowledge: (id: string) =>
    request<KnowledgeDocument>(`/learning/materials/${id}/to-knowledge`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};

/** Konsumsi SSE dari POST /chat/stream via ReadableStream. */
export async function streamChat(
  conversationId: string,
  message: string,
  onEvent: (event: StreamEvent) => void,
  attachments?: AttachmentPayload[],
): Promise<void> {
  const res = await fetch(`${BASE}/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversationId,
      message,
      ...(attachments?.length ? { attachments } : {}),
    }),
  });
  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? 'Gagal terhubung ke server');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';
    for (const frame of frames) {
      const dataLine = frame
        .split('\n')
        .find((line) => line.startsWith('data: '));
      if (!dataLine) continue;
      try {
        onEvent(JSON.parse(dataLine.slice(6)) as StreamEvent);
      } catch {
        /* frame tidak valid — abaikan */
      }
    }
  }
}
