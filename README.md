# 🎓 Cendekia AI — Education Chatbot dengan RAG

> **Sahabat Belajar Cerdas** — chatbot edukasi berbasis **Google Gemini AI** dengan sistem **RAG (Retrieval-Augmented Generation)**, dibangun untuk tugas *Pembuatan Proyek AI Chatbot* Hacktiv8.

![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Gemini](https://img.shields.io/badge/Google%20Gemini-2.5%20Flash-4285F4?logo=google&logoColor=white)

---

## ✨ Fitur Utama

| Fitur | Deskripsi |
|---|---|
| 🤖 **Tutor AI "Cendekia"** | Persona tutor yang sabar & menyenangkan, ditenagai **Gemini 2.5 Flash** |
| 📚 **RAG (Retrieval-Augmented Generation)** | Unggah materi (.pdf / .txt / .md) → teks dipotong (chunking) → di-embed dengan **gemini-embedding-001** → disimpan di **PostgreSQL + pgvector** → jawaban AI merujuk sumber dokumen beserta skor kemiripannya |
| ⚡ **Streaming SSE** | Jawaban mengalir kata-per-kata secara real-time seperti ChatGPT |
| 🎨 **Parameter Kreatif** | **Gaya bahasa** (santai/formal) dan **jenjang pendidikan** (SD/SMP/SMA/Kuliah/Umum) — system prompt beradaptasi otomatis |
| 🧠 **Memory Percakapan** | Riwayat multi-percakapan tersimpan permanen di PostgreSQL |
| 🚀 **Redis Cache** | Cache riwayat chat & metadata RAG untuk respons lebih cepat |
| 🛡️ **Rate Limiting** | Pembatasan 20 request/menit per IP berbasis Redis |
| 📝 **Markdown Penuh** | Jawaban mendukung heading, tabel, daftar, dan blok kode |
| 🎯 **Mode Kuis** | Minta Cendekia membuat soal pilihan ganda + kunci jawaban & pembahasan |

## 🖼️ Screenshot

> _Tambahkan screenshot UI di sini setelah aplikasi berjalan._

| Halaman Utama | Percakapan + Sumber RAG |
|---|---|
| ![Empty state](docs/screenshot-home.png) | ![Chat](docs/screenshot-chat.png) |

## 🏗️ Arsitektur

```
┌─────────────────┐         ┌──────────────────────────────────────────┐
│  React + Vite   │  HTTP/  │              NestJS API                  │
│  TailwindCSS    │──SSE───▶│  ┌────────┐ ┌──────────┐ ┌────────────┐  │
│  (frontend)     │         │  │  Chat  │ │Documents │ │Conversation│  │
└─────────────────┘         │  │ Module │ │ (RAG)    │ │   Module   │  │
                            │  └───┬────┘ └────┬─────┘ └─────┬──────┘  │
                            └──────┼───────────┼─────────────┼─────────┘
                                   │           │             │
                     ┌─────────────┼───────────┼─────────────┘
                     ▼             ▼           ▼
              ┌────────────┐ ┌──────────┐ ┌─────────────────────┐
              │   Redis    │ │  Gemini  │ │ PostgreSQL+pgvector │
              │ cache +    │ │ chat +   │ │ Prisma ORM          │
              │ rate limit │ │ embedding│ │ (vector search)     │
              └────────────┘ └──────────┘ └─────────────────────┘
```

**Alur RAG:**
1. **Ingestion** — dokumen diunggah → teks diekstrak → dipotong per ±1200 karakter (overlap 200) → setiap chunk di-embed (768 dimensi) → disimpan sebagai `vector(768)` di pgvector.
2. **Retrieval** — setiap pertanyaan di-embed → *cosine similarity search* (`<=>`) mengambil 4 chunk paling relevan (threshold 0.35).
3. **Augmentation** — chunk relevan disuntikkan ke system prompt → Gemini menjawab **berdasarkan sumber** → UI menampilkan chip sumber + skor kemiripan.

## 🧰 Tech Stack

| Layer | Teknologi |
|---|---|
| Frontend | React 18, Vite 5, TailwindCSS 3, react-markdown, lucide-react |
| Backend | NestJS 10, TypeScript |
| ORM & Database | Prisma 6, PostgreSQL 16 + ekstensi pgvector |
| Cache | Redis 7 (ioredis) |
| AI | Google Gemini API (`@google/genai`) — `gemini-2.5-flash` (chat) + `gemini-embedding-001` (embedding RAG) |
| Infra Dev | Docker Compose (PostgreSQL + Redis) |

## 🚀 Cara Menjalankan

### Prasyarat
- Node.js ≥ 20, Docker Desktop
- **Gemini API Key** — buat gratis di [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Jalankan database & cache

```bash
docker compose up -d
```

### 2. Setup backend

```bash
cd backend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
# ✏️  Edit .env → isi GEMINI_API_KEY dengan API key Anda

npx prisma migrate dev --name init   # buat tabel + ekstensi pgvector
npm run start:dev                    # API berjalan di http://localhost:3000/api
```

### 3. Setup frontend

```bash
cd frontend
npm install
npm run dev                          # UI berjalan di http://localhost:5173
```

Buka **http://localhost:5173** 🎉

## 📡 API Endpoints

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/conversations` | Daftar percakapan |
| `POST` | `/api/conversations` | Buat percakapan (`languageStyle`, `eduLevel`) |
| `GET` | `/api/conversations/:id` | Detail + seluruh pesan |
| `PATCH` | `/api/conversations/:id` | Ubah judul/parameter kreatif |
| `DELETE` | `/api/conversations/:id` | Hapus percakapan |
| `POST` | `/api/chat` | Kirim pesan (non-streaming) |
| `POST` | `/api/chat/stream` | Kirim pesan (streaming SSE) ⚡ |
| `GET` | `/api/documents` | Daftar dokumen basis pengetahuan |
| `POST` | `/api/documents/upload` | Unggah dokumen RAG (multipart, maks 10 MB) |
| `DELETE` | `/api/documents/:id` | Hapus dokumen |

## 📁 Struktur Proyek

```
├── backend/
│   ├── prisma/schema.prisma       # Model: Conversation, Message, Document, Chunk (vector 768)
│   └── src/
│       ├── chat/                  # Chat + SSE streaming + rate-limit guard
│       ├── conversations/         # CRUD percakapan
│       ├── documents/             # RAG: upload, chunking, embedding, vector search
│       ├── gemini/                # Wrapper Google Gemini (chat + embedding)
│       ├── prisma/                # Prisma service
│       └── redis/                 # Redis service (cache + rate limit, graceful fallback)
├── frontend/
│   └── src/
│       ├── components/            # Sidebar, MessageBubble, EmptyState, TypingIndicator
│       ├── api.ts                 # HTTP client + parser SSE
│       └── App.tsx                # Layout utama + state management
├── docker-compose.yml             # PostgreSQL (pgvector) + Redis
└── README.md
```

## 🔐 Keamanan

- `.env` (berisi Gemini API Key) **tidak pernah** di-commit — sudah masuk `.gitignore`.
- Validasi input dengan `class-validator` di seluruh endpoint.
- Rate limiting 20 req/menit per IP untuk endpoint chat.

---

Dibuat dengan ❤️ untuk tugas **Hacktiv8 — AI for Professional**.
