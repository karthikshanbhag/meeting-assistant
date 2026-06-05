import { Injectable } from '@nestjs/common';
import { config } from '../config';
import { StructuredLogger } from '../common/logger/structured-logger.service';

@Injectable()
export class IntegrationService {
  private readonly logger = new StructuredLogger();
  private readonly webhookUrl = config.discord.webhookUrl;

  async sendOverdueReminder(
    task: string,
    assignee: string,
    dueDate: Date,
    meetingTitle: string
  ): Promise<{ success: boolean; errorDetails?: string }> {
    const formattedDate = dueDate.toISOString().split('T')[0];

    // Rich Discord Embed payload
    const payload = {
      username: 'Hintro Meeting Assistant',
      avatar_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&q=80',
      embeds: [
        {
          title: '🚨 Overdue Action Item Reminder',
          color: 15158332, // Red color
          fields: [
            {
              name: 'Task Description',
              value: task,
              inline: false,
            },
            {
              name: 'Assigned To',
              value: assignee,
              inline: true,
            },
            {
              name: 'Due Date',
              value: formattedDate,
              inline: true,
            },
            {
              name: 'From Meeting',
              value: meetingTitle,
              inline: true,
            },
          ],
          timestamp: new Date().toISOString(),
          footer: {
            text: 'ntelligence System',
          },
        },
      ],
    };

    if (!this.webhookUrl) {
      this.logger.warn(
        `Discord webhook skipped: Webhook URL not configured. Output:\n${LogFormatter.keyPayload(payload)}`,
        'IntegrationService'
      );
      return { success: true };
    }

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Discord webhook returned status ${response.status}: ${errorText}`);
      }

      this.logger.log(`Overdue reminder notification sent successfully for task: "${task}" to ${assignee}`, 'IntegrationService');
      return { success: true };
    } catch (error: any) {
      this.logger.error(`Failed to send Discord webhook reminder: ${error.message}`, error.stack, 'IntegrationService');
      return { success: false, errorDetails: error.message };
    }
  }
}

// Utility helper to safely format webhook payload for local logging
const LogFormatter = {
  keyPayload(obj: any): string {
    return `==========================================\n[Discord Embed Webhook Notification]\n${global.JSON.stringify(obj, null, 2)}\n==========================================`;
  }
};
