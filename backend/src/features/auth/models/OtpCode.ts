import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  Default,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import User from './User';

export enum OtpPurpose {
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  PASSWORD_RESET = 'PASSWORD_RESET',
}

export interface PendingRegistrationPayload {
  firstName: string;
  lastName: string;
  phone: string | null;
  passwordHash: string;
  roleId: number;
}

@Table({
  tableName: 'OtpCodes',
  timestamps: true,
  indexes: [
    { fields: ['email', 'purpose'] },
    { fields: ['expiresAt'] },
  ],
})
export default class OtpCode extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number;

  @AllowNull(false)
  @Column(DataType.STRING)
  declare email: string;

  @AllowNull(true)
  @ForeignKey(() => User)
  @Column(DataType.INTEGER)
  declare userId: number | null;

  @AllowNull(false)
  @Column(DataType.ENUM(...Object.values(OtpPurpose)))
  declare purpose: OtpPurpose;

  @AllowNull(false)
  @Column(DataType.STRING)
  declare codeHash: string;

  @AllowNull(true)
  @Column(DataType.JSONB)
  declare payload: PendingRegistrationPayload | null;

  @AllowNull(false)
  @Default(0)
  @Column(DataType.INTEGER)
  declare attempts: number;

  @AllowNull(false)
  @Column(DataType.DATE)
  declare expiresAt: Date;

  @AllowNull(true)
  @Column(DataType.DATE)
  declare consumedAt: Date | null;

  @BelongsTo(() => User, { foreignKey: 'userId', as: 'user' })
  declare user?: User | null;
}
