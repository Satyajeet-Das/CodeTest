import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { ProblemsService } from './problems.service';
import { CreateProblemDto } from './dto/create-problem.dto';
import { UpdateProblemDto } from './dto/update-problem.dto';
import { QueryProblemsDto } from './dto/query-problems.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '../../generated/prisma/client';

@Controller('problems')
export class ProblemsController {
  constructor(private problemsService: ProblemsService) {}

  @Post()
  @Roles(Role.ADMIN)
  create(@Body() createProblemDto: CreateProblemDto) {
    return this.problemsService.create(createProblemDto);
  }

  @Get()
  @Public()
  findAll(@Query() queryDto: QueryProblemsDto) {
    return this.problemsService.findAll(queryDto);
  }

  @Get('categories')
  @Public()
  getCategories() {
    return this.problemsService.getCategories();
  }

  @Get('tags')
  @Public()
  getTags() {
    return this.problemsService.getTags();
  }

  @Get(':slug')
  @Public()
  findOne(@Param('slug') slug: string, @CurrentUser() user?: any) {
    return this.problemsService.findBySlug(slug, user?.id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  update(@Param('id') id: string, @Body() updateProblemDto: UpdateProblemDto) {
    return this.problemsService.update(id, updateProblemDto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  delete(@Param('id') id: string) {
    return this.problemsService.delete(id);
  }
}