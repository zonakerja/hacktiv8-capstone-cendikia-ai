import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GeminiService } from '../gemini/gemini.service';
import { SettingsService } from '../settings/settings.service';
import { DocumentsService } from '../documents/documents.service';
import { CoursesService } from './courses.service';
import { CreateMaterialDto, UpdateMaterialDto } from './dto/learning.dto';

const ENRICH_PROMPTS: Record<string, string> = {
  ringkas:
    'Ringkas materi kuliah berikut menjadi poin-poin penting yang mudah dihafal. Gunakan heading dan bullet point Markdown. Akhiri dengan 3 kata kunci utama.',
  kuis: 'Buat 5 soal kuis pilihan ganda (A-D) dari materi berikut untuk menguji pemahaman. Sertakan kunci jawaban beserta pembahasan singkat di bagian akhir.',
  flashcard:
    'Buat 8 flashcard belajar dari materi berikut dalam format tabel Markdown dua kolom: "Pertanyaan" dan "Jawaban". Buat pertanyaan yang menguji konsep inti.',
};

// Temperature per aksi (materi "Konfigurasi Gemini"): ringkasan harus setia
// pada isi (rendah), kuis butuh variasi soal (lebih tinggi).
const ENRICH_TEMPERATURE: Record<string, number> = {
  ringkas: 0.3,
  kuis: 0.7,
  flashcard: 0.5,
};

@Injectable()
export class MaterialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiService,
    private readonly settings: SettingsService,
    private readonly documents: DocumentsService,
    private readonly courses: CoursesService,
  ) {}

  findAll(userId: string) {
    return this.prisma.material.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: { course: { select: { id: true, name: true, color: true } } },
    });
  }

  async create(userId: string, dto: CreateMaterialDto) {
    if (dto.courseId) await this.courses.ensureOwned(dto.courseId, userId);
    return this.prisma.material.create({
      data: { ...dto, userId },
      include: { course: { select: { id: true, name: true, color: true } } },
    });
  }

  /** Buat materi dari file yang diunggah (.pdf / .txt / .md). */
  async createFromFile(
    userId: string,
    file: Express.Multer.File,
    courseId?: string,
    category?: string,
  ) {
    const text = await this.documents.extractText(file);
    if (!text.trim()) {
      throw new BadRequestException('Dokumen kosong atau teks tidak terbaca');
    }
    return this.create(userId, {
      title: file.originalname.replace(/\.[^.]+$/, ''),
      content: text.trim(),
      courseId: courseId || undefined,
      category: category || undefined,
    });
  }

  async update(id: string, userId: string, dto: UpdateMaterialDto) {
    await this.ensureOwned(id, userId);
    if (dto.courseId) await this.courses.ensureOwned(dto.courseId, userId);
    return this.prisma.material.update({
      where: { id },
      data: dto,
      include: { course: { select: { id: true, name: true, color: true } } },
    });
  }

  async remove(id: string, userId: string) {
    await this.ensureOwned(id, userId);
    await this.prisma.material.delete({ where: { id } });
    return { deleted: true };
  }

  /**
   * Perkaya materi dengan AI: ringkasan (disimpan), kuis, atau flashcard.
   */
  async enrich(id: string, userId: string, action: string) {
    const material = await this.getOwned(id, userId);
    const apiKey = await this.settings.getGeminiKey(userId);

    const prompt = `${ENRICH_PROMPTS[action]}\n\n=== MATERI: ${material.title} ===\n\n${material.content}`;
    const result = await this.gemini.generate(
      [{ role: 'user', content: prompt }],
      'Kamu adalah asisten belajar yang membantu mahasiswa memahami materi kuliah. Jawab dalam bahasa Indonesia dengan format Markdown yang rapi.',
      { apiKey, temperature: ENRICH_TEMPERATURE[action] ?? 0.5 },
    );

    if (action === 'ringkas') {
      await this.prisma.material.update({
        where: { id },
        data: { summary: result },
      });
    }
    return { action, result };
  }

  /** Jadikan materi sebagai dokumen basis pengetahuan RAG untuk chatbot. */
  async toKnowledge(id: string, userId: string) {
    const material = await this.getOwned(id, userId);
    const text = material.summary
      ? `${material.content}\n\n## Ringkasan\n${material.summary}`
      : material.content;
    return this.documents.ingestText(
      material.title,
      `materi-${material.title}.md`,
      text,
      userId,
    );
  }

  private async getOwned(id: string, userId: string) {
    const material = await this.prisma.material.findFirst({
      where: { id, userId },
    });
    if (!material) throw new NotFoundException('Materi tidak ditemukan');
    return material;
  }

  private async ensureOwned(id: string, userId: string) {
    await this.getOwned(id, userId);
  }
}
