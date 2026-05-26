import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProblemDto } from './dto/create-problem.dto';
import { UpdateProblemDto } from './dto/update-problem.dto';
import { QueryProblemsDto } from './dto/query-problems.dto';

@Injectable()
export class ProblemsService {
  constructor(private prisma: PrismaService) {}

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async create(createProblemDto: CreateProblemDto) {
    const slug = this.generateSlug(createProblemDto.title);

    const existing = await this.prisma.problem.findUnique({
      where: { slug },
    });

    if (existing) {
      throw new ConflictException('Problem with this title already exists');
    }

    const problem = await this.prisma.problem.create({
      data: {
        ...createProblemDto,
        slug,
      },
    });

    return problem;
  }

  async findAll(queryDto: QueryProblemsDto) {
    const { difficulty, category, tag, search, page = 1, limit = 20 } = queryDto;

    const where: any = {};

    if (difficulty) {
      where.difficulty = difficulty;
    }

    if (category) {
      where.category = {
        has: category,
      };
    }

    if (tag) {
      where.tags = {
        has: tag,
      };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [problems, total] = await Promise.all([
      this.prisma.problem.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          slug: true,
          title: true,
          difficulty: true,
          category: true,
          tags: true,
          acceptance: true,
          totalAttempts: true,
        },
      }),
      this.prisma.problem.count({ where }),
    ]);

    return {
      data: problems,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findBySlug(slug: string, userId?: string) {
    const problem = await this.prisma.problem.findUnique({
      where: { slug },
      include: {
        testCases: {
          where: { isHidden: false },
          select: {
            id: true,
            input: true,
            output: true,
            explanation: true,
          },
        },
      },
    });

    if (!problem) {
      throw new NotFoundException('Problem not found');
    }

    let userProgress: {
      id: string;
      problemId: string;
      userId: string;
      solved: boolean;
      attempts: number;
      bestRuntime: number | null;
      bestMemory: number | null;
      lastAttemptAt: Date;
      solvedAt: Date | null;
    } | null = null;
    if (userId) {
      userProgress = await this.prisma.userProgress.findUnique({
        where: {
          userId_problemId: {
            userId,
            problemId: problem.id,
          },
        },
      });
    }

    return {
      ...problem,
      userProgress,
    };
  }

  async update(id: string, updateProblemDto: UpdateProblemDto) {
    const problem = await this.prisma.problem.findUnique({
      where: { id },
    });

    if (!problem) {
      throw new NotFoundException('Problem not found');
    }

    const updated = await this.prisma.problem.update({
      where: { id },
      data: updateProblemDto,
    });

    return updated;
  }

  async delete(id: string) {
    const problem = await this.prisma.problem.findUnique({
      where: { id },
    });

    if (!problem) {
      throw new NotFoundException('Problem not found');
    }

    await this.prisma.problem.delete({
      where: { id },
    });

    return { message: 'Problem deleted successfully' };
  }

  async getCategories() {
    const problems = await this.prisma.problem.findMany({
      select: { category: true },
    });

    const categories = new Set<string>();
    problems.forEach((p) => p.category.forEach((c) => categories.add(c)));

    return Array.from(categories).sort();
  }

  async getTags() {
    const problems = await this.prisma.problem.findMany({
      select: { tags: true },
    });

    const tags = new Set<string>();
    problems.forEach((p) => p.tags.forEach((t) => tags.add(t)));

    return Array.from(tags).sort();
  }
}