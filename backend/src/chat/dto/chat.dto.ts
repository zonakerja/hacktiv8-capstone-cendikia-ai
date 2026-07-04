import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class ChatDto {
  @IsUUID()
  conversationId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  message: string;
}
