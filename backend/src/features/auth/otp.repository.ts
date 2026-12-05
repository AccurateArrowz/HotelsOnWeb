import { Op, Transaction } from 'sequelize';
import { BaseRepository } from '@/common/base.repository';
import OtpCode, { OtpPurpose } from '@/features/auth/models/OtpCode';

/**
 * Repository for OTP code persistence and cleanup
 */
export class OtpRepository extends BaseRepository<OtpCode> {
  constructor() {
    super(OtpCode);
  }

  /**
   * Find the most recent unconsumed OTP for an email and purpose
   */
  async findLatestActive(
    email: string,
    purpose: OtpPurpose,
    transaction?: Transaction
  ): Promise<OtpCode | null> {
    return this.model.findOne({
      where: {
        email,
        purpose,
        consumedAt: null,
      },
      order: [['createdAt', 'DESC']],
      transaction,
    });
  }

  /**
   * Find the most recent OTP (including expired) for an email and purpose
   */
  async findLatestByEmailAndPurpose(
    email: string,
    purpose: OtpPurpose
  ): Promise<OtpCode | null> {
    return this.model.findOne({
      where: { email, purpose },
      order: [['createdAt', 'DESC']],
    });
  }

  /**
   * Mark all active OTPs for an email and purpose as consumed
   */
  async invalidateActive(
    email: string,
    purpose: OtpPurpose,
    transaction?: Transaction
  ): Promise<void> {
    await this.model.update(
      { consumedAt: new Date() },
      {
        where: {
          email,
          purpose,
          consumedAt: null,
        },
        transaction,
      }
    );
  }

  /**
   * Delete expired OTP records
   */
  async deleteExpired(): Promise<number> {
    return this.deleteWhere({
      expiresAt: {
        [Op.lt]: new Date(),
      },
    });
  }
}
