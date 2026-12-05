import crypto from 'crypto';
import { Transaction } from 'sequelize';
import { HttpError } from '@/common/http-error';
import OtpCode, { OtpPurpose, PendingRegistrationPayload } from '@/features/auth/models/OtpCode';
import { OtpRepository } from './otp.repository';

const OTP_EXPIRY_SECONDS = parseInt(process.env.OTP_EXPIRY_SECONDS || '600', 10); // 10 minutes
const OTP_RESEND_COOLDOWN_SECONDS = parseInt(process.env.OTP_RESEND_COOLDOWN_SECONDS || '60', 10); // 60 seconds
const OTP_MAX_ATTEMPTS = parseInt(process.env.OTP_MAX_ATTEMPTS || '5', 10);

export interface IssueOtpOptions {
  email: string;
  purpose: OtpPurpose;
  userId?: number | null;
  payload?: PendingRegistrationPayload | null;
  enforceCooldown?: boolean;
}

export interface VerifyOtpOptions {
  email: string;
  purpose: OtpPurpose;
  otp: string;
  consume?: boolean;
  transaction?: Transaction;
}

/**
 * Service for generating, hashing, rate-limiting, and verifying OTP codes
 */
export class OtpService {
  private otpRepository: OtpRepository;
  private otpSecret: string;

  constructor() {
    this.otpRepository = new OtpRepository();
    this.otpSecret = process.env.OTP_SECRET || process.env.JWT_SECRET || 'your-secret-key';
  }

  private generateCode(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  private hashCode(email: string, purpose: OtpPurpose, otp: string): string {
    return crypto
      .createHmac('sha256', this.otpSecret)
      .update(`${purpose}:${email.toLowerCase().trim()}:${otp}`)
      .digest('hex');
  }

  private timingSafeEqualHex(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length !== bufB.length) {
      return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
  }

  /**
   * Check remaining cooldown seconds for an email + purpose (0 if ready)
   */
  async getRemainingCooldownSeconds(email: string, purpose: OtpPurpose): Promise<number> {
    const normalizedEmail = email.toLowerCase().trim();
    const latest = await this.otpRepository.findLatestActive(normalizedEmail, purpose);
    if (!latest) return 0;

    const elapsedMs = Date.now() - new Date(latest.createdAt).getTime();
    const cooldownMs = OTP_RESEND_COOLDOWN_SECONDS * 1000;
    if (elapsedMs < cooldownMs) {
      return Math.ceil((cooldownMs - elapsedMs) / 1000);
    }
    return 0;
  }

  /**
   * Issue a new OTP code, invalidating any prior active OTP for the same email & purpose
   */
  async issueOtp(options: IssueOtpOptions): Promise<{ otp: string; expiresInSeconds: number }> {
    const normalizedEmail = options.email.toLowerCase().trim();

    if (options.enforceCooldown !== false) {
      const remaining = await this.getRemainingCooldownSeconds(normalizedEmail, options.purpose);
      if (remaining > 0) {
        throw new HttpError(
          429,
          `Please wait ${remaining} seconds before requesting a new OTP`,
          { retryAfterSeconds: remaining }
        );
      }
    }

    await this.otpRepository.invalidateActive(normalizedEmail, options.purpose);

    const otp = this.generateCode();
    const codeHash = this.hashCode(normalizedEmail, options.purpose, otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);

    await this.otpRepository.create({
      email: normalizedEmail,
      userId: options.userId ?? null,
      purpose: options.purpose,
      codeHash,
      payload: options.payload ?? null,
      attempts: 0,
      expiresAt,
      consumedAt: null,
    });

    return { otp, expiresInSeconds: OTP_EXPIRY_SECONDS };
  }

  /**
   * Get the latest pending registration payload for resending verification OTP
   */
  async getLatestPendingRegistrationPayload(email: string): Promise<PendingRegistrationPayload | null> {
    const normalizedEmail = email.toLowerCase().trim();
    const latest = await this.otpRepository.findLatestByEmailAndPurpose(
      normalizedEmail,
      OtpPurpose.EMAIL_VERIFICATION
    );
    return latest?.payload ?? null;
  }

  /**
   * Verify an OTP code with brute-force attempt tracking and timing-safe comparison
   */
  async verifyOtp(options: VerifyOtpOptions): Promise<OtpCode> {
    const normalizedEmail = options.email.toLowerCase().trim();
    const record = await this.otpRepository.findLatestActive(
      normalizedEmail,
      options.purpose,
      options.transaction
    );

    if (!record) {
      throw HttpError.badRequest('Invalid or expired OTP');
    }

    if (new Date() > new Date(record.expiresAt)) {
      await record.update({ consumedAt: new Date() }, { transaction: options.transaction });
      throw HttpError.badRequest('OTP has expired. Please request a new one');
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await record.update({ consumedAt: new Date() }, { transaction: options.transaction });
      throw new HttpError(429, 'Too many failed OTP attempts. Please request a new one');
    }

    const candidateHash = this.hashCode(normalizedEmail, options.purpose, options.otp.trim());
    const isMatch = this.timingSafeEqualHex(record.codeHash, candidateHash);

    if (!isMatch) {
      const nextAttempts = record.attempts + 1;
      await record.update(
        {
          attempts: nextAttempts,
          ...(nextAttempts >= OTP_MAX_ATTEMPTS ? { consumedAt: new Date() } : {}),
        },
        { transaction: options.transaction }
      );
      throw HttpError.badRequest('Invalid or expired OTP');
    }

    if (options.consume !== false) {
      await record.update({ consumedAt: new Date() }, { transaction: options.transaction });
    }

    return record;
  }
}
