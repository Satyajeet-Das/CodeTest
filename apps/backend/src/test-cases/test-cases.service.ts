import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTestCaseDto } from './dto/create-test-case.dto';

@Injectable()
export class TestCasesService {
  constructor(private prisma: PrismaService) {}

  async create(createTestCaseDto: CreateTestCaseDto) {
    const problem = await this.prisma.problem.findUnique({
      where: { id: createTestCaseDto.problemId },
    });

    if (!problem) {
      throw new NotFoundException('Problem not found');
    }

    const testCase = await this.prisma.testCase.create({
      data: createTestCaseDto,
    });

    return testCase;
  }

  async findByProblem(problemId: string, includeHidden = false) {
    const where: any = { problemId };
    if (!includeHidden) {
      where.isHidden = false;
    }

    return this.prisma.testCase.findMany({
      where,
      orderBy: { isHidden: 'asc' },
    });
  }

  async delete(id: string) {
    const testCase = await this.prisma.testCase.findUnique({
      where: { id },
    });

    if (!testCase) {
      throw new NotFoundException('Test case not found');
    }

    await this.prisma.testCase.delete({
      where: { id },
    });

    return { message: 'Test case deleted successfully' };
  }
}