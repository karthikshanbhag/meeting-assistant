import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { config, validateConfig } from './config';
import { StructuredLogger } from './common/logger/structured-logger.service';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap() {
  // 1. Validate environment configuration
  validateConfig();

  const logger = new StructuredLogger();
  
  // 2. Initialize Nest Application
  const app = await NestFactory.create(AppModule, {
    logger,
  });

  // 3. Configure CORS (allow all origins as required)
  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // 4. Configure global NestJS middlewares/pipes/filters/interceptors
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strips non-whitelisted request parameters
      transform: true, // Automatically transforms payloads to match DTO classes
    }),
  );
  
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  // 5. Configure Swagger OpenAPI documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Hintro Meeting Intelligence Service')
    .setDescription(
      'A backend service that helps users manage meetings, run AI-powered analysis with citations, track action items, and trigger overdue reminder webhooks.'
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api-docs', app, document);

  // 6. Start listening
  const port = config.port;
  await app.listen(port, '0.0.0.0');
  logger.log(`Meeting Intelligence Service running on: http://localhost:${port}`, 'Bootstrap');
  logger.log(`Swagger OpenAPI Documentation available at: http://localhost:${port}/api-docs`, 'Bootstrap');
}

bootstrap();
