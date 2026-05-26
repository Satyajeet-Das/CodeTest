import { IsString, IsBoolean, IsObject, IsOptional, IsInt, Min } from 'class-validator';

export class CreateTestCaseDto {
  @IsString()
  problemId: string;

  @IsObject()
  input: any;

  @IsObject()
  output: any;

  @IsString()
  @IsOptional()
  explanation?: string;

  @IsBoolean()
  @IsOptional()
  isHidden?: boolean;

  @IsInt()
  @Min(1)
  @IsOptional()
  weight?: number;

  @IsInt()
  @Min(100)
  @IsOptional()
  timeLimit?: number;

  @IsInt()
  @Min(64)
  @IsOptional()
  memoryLimit?: number;
}