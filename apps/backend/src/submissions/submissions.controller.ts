import { Controller, Post, Get, Body, Param, Query } from '@nestjs/common';
import { SubmissionsService } from './submissions.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('submissions')
export class SubmissionsController {
  constructor(private submissionsService: SubmissionsService) {}

  @Post()
  submit(@CurrentUser() user: any, @Body() createSubmissionDto: CreateSubmissionDto) {
    return this.submissionsService.submit(user.id, createSubmissionDto);
  }

  @Get()
  findByUser(@CurrentUser() user: any, @Query('problemId') problemId?: string) {
    return this.submissionsService.findByUser(user.id, problemId);
  }

  @Get('stats')
  getStats(@CurrentUser() user: any) {
    return this.submissionsService.getStats(user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.submissionsService.findOne(id, user.id);
  }
}