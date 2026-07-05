-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN     "mode" TEXT NOT NULL DEFAULT 'chat';

-- AlterTable
ALTER TABLE "Course" ALTER COLUMN "color" SET DEFAULT '#0ea5e9';
