import { IsString, IsEnum, IsArray, IsOptional, IsObject, IsNumber, Min } from 'class-validator';
import { Difficulty } from '../../../generated/prisma/client';

export class CreateProblemDto {
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsEnum(Difficulty)
  difficulty: Difficulty;

  @IsArray()
  @IsString({ each: true })
  category: string[];

  @IsArray()
  @IsString({ each: true })
  tags: string[];

  @IsObject()
  examples: any;

  @IsString()
  @IsOptional()
  constraints?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  hints?: string[];

  @IsObject()
  starterCode: any;
}