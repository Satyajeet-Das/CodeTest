import { Processor, Process } from '@nestjs/bull';
import bull from 'bull';
import { PrismaService } from '../../prisma/prisma.service';
import { ExecutionService } from '../execution/execution.service';
import { SubmissionStatus } from '../../generated/prisma/client';

interface SubmissionJob {
  submissionId: string;
  userId: string;
  problemId: string;
  code: string;
  language: string;
}

@Processor('submissions')
export class SubmissionsProcessor {
  constructor(
    private prisma: PrismaService,
    private executionService: ExecutionService,
  ) {}

  @Process('execute')
  async handleExecution(job: bull.Job<SubmissionJob>) {
    const { submissionId, problemId, code, language } = job.data;

    try {
      // Update status to RUNNING
      await this.prisma.submission.update({
        where: { id: submissionId },
        data: { status: SubmissionStatus.RUNNING },
      });

      // Get test cases
      const testCases = await this.prisma.testCase.findMany({
        where: { problemId },
        orderBy: { isHidden: 'asc' },
      });

      let passedTests = 0;
      let totalRuntime = 0;
      let maxMemory = 0;
      let failedReason: string | null = null;
      let finalStatus: SubmissionStatus = SubmissionStatus.ACCEPTED;

      // Run each test case
      for (const testCase of testCases) {
        const result = await this.executionService.executeCode(
          code,
          language as any,
          testCase.input,
          testCase.timeLimit,
          testCase.memoryLimit,
        );

        if (!result.success) {
          finalStatus = SubmissionStatus.RUNTIME_ERROR;
          failedReason = result.error ?? null;
          break;
        }

        totalRuntime += result.runtime || 0;
        maxMemory = Math.max(maxMemory, result.memory || 0);

        // Compare output
        const expectedOutput = JSON.stringify(testCase.output);
        const actualOutput = result.output?.trim();

        if (expectedOutput === actualOutput) {
          passedTests++;
        } else {
          finalStatus = SubmissionStatus.WRONG_ANSWER;
          failedReason = `Expected: ${expectedOutput}, Got: ${actualOutput}`;
          break;
        }

        // Check time limit
        if (result.runtime && result.runtime > testCase.timeLimit) {
          finalStatus = SubmissionStatus.TIME_LIMIT_EXCEEDED;
          failedReason = `Time limit exceeded: ${result.runtime}ms > ${testCase.timeLimit}ms`;
          break;
        }
      }

      // Update submission
      await this.prisma.submission.update({
        where: { id: submissionId },
        data: {
          status: finalStatus,
          testsPassed: passedTests,
          testsTotal: testCases.length,
          runtime: Math.round(totalRuntime / testCases.length),
          memory: maxMemory,
          errorMsg: failedReason,
        },
      });

      // Update user progress if accepted
      if (finalStatus === SubmissionStatus.ACCEPTED) {
        const { userId } = job.data;
        
        const existingProgress = await this.prisma.userProgress.findUnique({
          where: {
            userId_problemId: { userId, problemId },
          },
        });

        if (existingProgress) {
          await this.prisma.userProgress.update({
            where: { userId_problemId: { userId, problemId } },
            data: {
              solved: true,
              attempts: { increment: 1 },
              bestRuntime: existingProgress.bestRuntime
                ? Math.min(existingProgress.bestRuntime, totalRuntime)
                : totalRuntime,
              solvedAt: new Date(),
            },
          });
        } else {
          await this.prisma.userProgress.create({
            data: {
              userId,
              problemId,
              solved: true,
              attempts: 1,
              bestRuntime: totalRuntime,
              solvedAt: new Date(),
            },
          });
        }

        // Update problem stats
        await this.prisma.problem.update({
          where: { id: problemId },
          data: {
            totalAttempts: { increment: 1 },
          },
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Execution error:', error);

      await this.prisma.submission.update({
        where: { id: submissionId },
        data: {
          status: SubmissionStatus.RUNTIME_ERROR,
          errorMsg: error.message,
        },
      });

      throw error;
    }
  }
}