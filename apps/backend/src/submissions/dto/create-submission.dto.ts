import { IsString, IsEnum } from 'class-validator';
import { Language } from '../../../generated/prisma/client';

export class CreateSubmissionDto {
  @IsString()
  problemId: string;

  @IsString()
  code: string;

  @IsEnum(Language)
  language: Language;
}