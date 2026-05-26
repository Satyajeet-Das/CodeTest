import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import bull from 'bull';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { SubmissionStatus } from '../../generated/prisma/client';

@Injectable()
export class SubmissionsService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('submissions') private submissionsQueue: bull.Queue,
  ) {}

  async submit(userId: string, createSubmissionDto: CreateSubmissionDto) {
    const { problemId, code, language } = createSubmissionDto;

    // Check if problem exists
    const problem = await this.prisma.problem.findUnique({
      where: { id: problemId },
      include: { testCases: true },
    });

    if (!problem) {
      throw new Error('Problem not found');
    }

    // Create submission
    const submission = await this.prisma.submission.create({
      data: {
        userId,
        problemId,
        code,
        language,
        status: SubmissionStatus.PENDING,
        testsTotal: problem.testCases.length,
      },
    });

    // Add to queue
    await this.submissionsQueue.add('execute', {
      submissionId: submission.id,
      userId,
      problemId,
      code,
      language,
    });

    return submission;
  }

  async findByUser(userId: string, problemId?: string) {
    const where: any = { userId };
    if (problemId) {
      where.problemId = problemId;
    }

    return this.prisma.submission.findMany({
      where,
      orderBy: { submittedAt: 'desc' },
      include: {
        problem: {
          select: {
            id: true,
            title: true,
            slug: true,
            difficulty: true,
          },
        },
      },
      take: 50,
    });
  }

  async findOne(id: string, userId: string) {
    const submission = await this.prisma.submission.findFirst({
      where: { id, userId },
      include: {
        problem: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
    });

    return submission;
  }

  async getStats(userId: string) {
    const [total, accepted, submissions] = await Promise.all([
      this.prisma.submission.count({ where: { userId } }),
      this.prisma.submission.count({
        where: { userId, status: SubmissionStatus.ACCEPTED },
      }),
      this.prisma.submission.groupBy({
        by: ['status'],
        where: { userId },
        _count: { status: true },
      }),
    ]);

    return {
      total,
      accepted,
      acceptanceRate: total > 0 ? (accepted / total) * 100 : 0,
      breakdown: submissions.map((s) => ({
        status: s.status,
        count: s._count.status,
      })),
    };
  }
}