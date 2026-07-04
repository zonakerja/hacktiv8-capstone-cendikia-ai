import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const LANGUAGE_STYLES = ['santai', 'formal'] as const;
export const EDU_LEVELS = ['umum', 'sd', 'smp', 'sma', 'kuliah'] as const;

export class CreateConversationDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @IsIn(LANGUAGE_STYLES as unknown as string[])
  languageStyle?: string;

  @IsOptional()
  @IsIn(EDU_LEVELS as unknown as string[])
  eduLevel?: string;
}

export class UpdateConversationDto extends CreateConversationDto {}
