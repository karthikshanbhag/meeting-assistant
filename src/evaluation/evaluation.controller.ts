import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { config } from '../config';

@ApiTags('Evaluation')
@Controller()
export class EvaluationController {
  @Get('health')
  @ApiOperation({ summary: 'Health check endpoint' })
  @ApiResponse({ status: 200, description: 'Service is healthy.' })
  health() {
    return { status: 'UP' };
  }

  @Get('api/evaluation')
  @ApiOperation({ summary: 'Candidate assignment evaluation payload' })
  @ApiResponse({ status: 200, description: 'Evaluation metadata payload.' })
  getEvaluation() {
    return {
      candidateName: config.evaluator.candidateName,
      email: config.evaluator.candidateEmail,
      repositoryUrl: config.evaluator.repositoryUrl,
      deployedUrl: config.evaluator.deployedUrl,
      externalIntegration: 'Discord Webhook Integration',
      features: [
        'Authentication',
        'Meeting Management',
        'AI Analysis with Grounding & Citation Validation',
        'Action Item Management',
        'Overdue Detection',
        'Scheduled Reminder Job',
        'Structured Logging with Request Traceability',
      ],
    };
  }
}
