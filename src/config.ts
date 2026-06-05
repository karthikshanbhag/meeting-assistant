import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  database: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:password123@localhost:5432/meeting_assistant?schema=public',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'super_secret_jwt_key_change_me_in_production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
  },
  discord: {
    webhookUrl: process.env.DISCORD_WEBHOOK_URL || '',
  },
  evaluator: {
    candidateName: process.env.CANDIDATE_NAME || 'Karthik Shanbhag',
    candidateEmail: process.env.CANDIDATE_EMAIL || 'karthik@example.com',
    repositoryUrl: process.env.REPOSITORY_URL || 'https://github.com/karthikshanbhag/-AI-Job-Assistant-Saas-Platform',
    deployedUrl: process.env.DEPLOYED_URL || 'http://localhost:3000',
  },
};

export function validateConfig() {
  const missingConfigs: string[] = [];

  if (!config.jwt.secret || config.jwt.secret === 'super_secret_jwt_key_change_me_in_production') {
    if (config.nodeEnv === 'production') {
      missingConfigs.push('JWT_SECRET (must be custom/secure in production)');
    }
  }

  if (!config.database.url) {
    missingConfigs.push('DATABASE_URL');
  }

  if (missingConfigs.length > 0) {
    throw new Error(`Configuration Error: Missing variables: ${missingConfigs.join(', ')}`);
  }
}
