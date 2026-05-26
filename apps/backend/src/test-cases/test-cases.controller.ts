import { Controller, Get, Post, Delete, Body, Param, Query } from '@nestjs/common';
import { TestCasesService } from './test-cases.service';
import { CreateTestCaseDto } from './dto/create-test-case.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../../generated/prisma/client';

@Controller('test-cases')
export class TestCasesController {
  constructor(private testCasesService: TestCasesService) {}

  @Post()
  @Roles(Role.ADMIN)
  create(@Body() createTestCaseDto: CreateTestCaseDto) {
    return this.testCasesService.create(createTestCaseDto);
  }

  @Get('problem/:problemId')
  @Roles(Role.ADMIN)
  findByProblem(
    @Param('problemId') problemId: string,
    @Query('includeHidden') includeHidden?: boolean,
  ) {
    return this.testCasesService.findByProblem(problemId, includeHidden);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  delete(@Param('id') id: string) {
    return this.testCasesService.delete(id);
  }
}