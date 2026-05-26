import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { SubmissionsService } from './submissions.service';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsProcessor } from './submissions.processor';
import { ExecutionModule } from '../execution/execution.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'submissions',
    }),
    ExecutionModule,
  ],
  controllers: [SubmissionsController],
  providers: [SubmissionsService, SubmissionsProcessor],
})
export class SubmissionsModule {}