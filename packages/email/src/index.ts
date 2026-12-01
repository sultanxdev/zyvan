// ─────────────────────────────────────────────────────────────
// Zyvan Email Package — Transactional Emails
// Supports Resend HTTP API (production), plain SMTP (e.g. Mailpit),
// and safe structured logging fallback in local development/test.
// ─────────────────────────────────────────────────────────────

import net from 'node:net';
import { getEnv } from '@zyvan/config';
import { logger } from '@zyvan/logger';

export interface EmailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export interface EmailSendResult {
  delivered: boolean;
  provider: 'resend' | 'smtp' | 'log';
  id?: string;
}

async function sendViaResend(apiKey: string, from: string, msg: EmailMessage): Promise<EmailSendResult> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: Array.isArray(msg.to) ? msg.to : [msg.to],
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Resend API error ${response.status}: ${errText}`);
  }

  const data = (await response.json()) as { id?: string };
  return { delivered: true, provider: 'resend', id: data.id };
}

async function sendViaSmtp(
  host: string,
  port: number,
  from: string,
  msg: EmailMessage
): Promise<EmailSendResult> {
  const recipients = Array.isArray(msg.to) ? msg.to : [msg.to];
  const senderAddress = from.match(/<([^>]+)>/)?.[1] || from;

  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    let buffer = '';
    let step = 0;

    const cleanup = () => {
      socket.removeAllListeners();
      socket.destroy();
    };

    socket.setTimeout(5000, () => {
      cleanup();
      reject(new Error(`SMTP timeout connecting to ${host}:${port}`));
    });

    socket.on('error', (err) => {
      cleanup();
      reject(err);
    });

    const sendLine = (line: string) => {
      socket.write(`${line}\r\n`);
    };

    const rawHeaders = [
      `From: ${from}`,
      `To: ${recipients.join(', ')}`,
      `Subject: ${msg.subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      '',
      msg.html,
      '.',
    ].join('\r\n');

    let rcptIdx = 0;

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\r\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line) continue;
        const code = parseInt(line.slice(0, 3), 10);
        if (line[3] === '-') continue; // Multiline SMTP response

        if (code >= 400) {
          cleanup();
          reject(new Error(`SMTP server error: ${line}`));
          return;
        }

        if (step === 0 && code === 220) {
          step = 1;
          sendLine('HELO zyvan.local');
        } else if (step === 1 && code === 250) {
          step = 2;
          sendLine(`MAIL FROM:<${senderAddress}>`);
        } else if (step === 2 && code === 250) {
          step = 3;
          sendLine(`RCPT TO:<${recipients[rcptIdx]}>`);
          rcptIdx++;
        } else if (step === 3 && code === 250) {
          if (rcptIdx < recipients.length) {
            sendLine(`RCPT TO:<${recipients[rcptIdx]}>`);
            rcptIdx++;
          } else {
            step = 4;
            sendLine('DATA');
          }
        } else if (step === 4 && code === 354) {
          step = 5;
          sendLine(rawHeaders);
        } else if (step === 5 && code === 250) {
          step = 6;
          sendLine('QUIT');
        } else if (step === 6) {
          cleanup();
          resolve({ delivered: true, provider: 'smtp' });
          return;
        }
      }
    });
  });
}

export async function sendEmail(msg: EmailMessage): Promise<EmailSendResult> {
  const env = getEnv();

  if (env.RESEND_API_KEY) {
    try {
      return await sendViaResend(env.RESEND_API_KEY, env.EMAIL_FROM, msg);
    } catch (err) {
      logger.error({ err, to: msg.to, subject: msg.subject }, 'Failed sending email via Resend');
      throw err;
    }
  }

  if (env.SMTP_HOST) {
    try {
      return await sendViaSmtp(env.SMTP_HOST, env.SMTP_PORT || 1025, env.EMAIL_FROM, msg);
    } catch (err) {
      logger.warn({ err, to: msg.to, subject: msg.subject }, 'SMTP delivery failed; falling back to dev log');
    }
  }

  logger.info(
    {
      to: msg.to,
      subject: msg.subject,
      preview: msg.text || msg.html.replace(/<[^>]+>/g, ' ').slice(0, 200),
    },
    'Transactional email logged (no RESEND_API_KEY or SMTP_HOST configured)'
  );
  return { delivered: false, provider: 'log' };
}

export function buildVerificationEmail(url: string, name?: string): { subject: string; html: string; text: string } {
  const greeting = name ? `Hi ${name},` : 'Hi there,';
  return {
    subject: 'Verify your Zyvan email address',
    text: `${greeting}\n\nVerify your email address by visiting: ${url}\n\nIf you did not create a Zyvan account, ignore this email.`,
    html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;">
      <h2>Verify your Zyvan account</h2>
      <p>${greeting}</p>
      <p>Click the button below to verify your email address and activate full access.</p>
      <p style="margin:24px 0;"><a href="${url}" style="background:#00DC5A;color:#050505;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">Verify Email Address</a></p>
      <p style="color:#666;font-size:12px;">Or copy this link: ${url}</p>
    </div>`,
  };
}

export function buildPasswordResetEmail(url: string, name?: string): { subject: string; html: string; text: string } {
  const greeting = name ? `Hi ${name},` : 'Hi there,';
  return {
    subject: 'Reset your Zyvan password',
    text: `${greeting}\n\nReset your password using this link: ${url}\n\nThis link expires soon. If you didn't request this, you can safely ignore this message.`,
    html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;">
      <h2>Reset your Zyvan password</h2>
      <p>${greeting}</p>
      <p>We received a request to reset the password for your Zyvan account.</p>
      <p style="margin:24px 0;"><a href="${url}" style="background:#00DC5A;color:#050505;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">Reset Password</a></p>
      <p style="color:#666;font-size:12px;">Or copy this link: ${url}</p>
    </div>`,
  };
}

export function buildInvitationEmail(params: {
  inviteUrl: string;
  organizationName: string;
  inviterName: string;
  role: string;
}): { subject: string; html: string; text: string } {
  return {
    subject: `You've been invited to join ${params.organizationName} on Zyvan`,
    text: `${params.inviterName} invited you to join ${params.organizationName} as ${params.role}. Accept invitation: ${params.inviteUrl}`,
    html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;">
      <h2>Join ${params.organizationName} on Zyvan</h2>
      <p><strong>${params.inviterName}</strong> invited you to collaborate as <strong>${params.role}</strong>.</p>
      <p style="margin:24px 0;"><a href="${params.inviteUrl}" style="background:#00DC5A;color:#050505;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">Accept Invitation</a></p>
      <p style="color:#666;font-size:12px;">Or open: ${params.inviteUrl}</p>
    </div>`,
  };
}

export function buildCircuitBreakerAlertEmail(params: {
  organizationName: string;
  destinationUrl: string;
  consecutiveFailures: number;
}): { subject: string; html: string; text: string } {
  return {
    subject: `[Zyvan Alert] Destination auto-paused after ${params.consecutiveFailures} failures`,
    text: `Destination ${params.destinationUrl} in ${params.organizationName} was automatically paused after ${params.consecutiveFailures} consecutive failures. Review your DLQ and re-enable the destination once fixed.`,
    html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;">
      <h2 style="color:#dc2626;">Destination Circuit Breaker Opened</h2>
      <p>Webhook delivery to <code>${params.destinationUrl}</code> in <strong>${params.organizationName}</strong> was automatically paused after <strong>${params.consecutiveFailures}</strong> consecutive failures.</p>
      <p>Inspect failing deliveries in the Zyvan Dead Letter Queue and resume the destination once your endpoint is healthy.</p>
    </div>`,
  };
}
