import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  HasMany,
  BelongsToMany,
} from 'sequelize-typescript';
import Permission from './Permission';
import RolePermission from './RolePermission';
import User from '@/features/auth/models/User';
import HotelStaff from '@/features/hotel/models/HotelStaff';

@Table({
  tableName: 'Roles',
  timestamps: true,
})
export default class Role extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'key' }) //'key' means the machine readable form of the roleName
  declare name: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'label' })
  declare label: string;

  @BelongsToMany(() => Permission, () => RolePermission, 'roleId', 'permissionId')
  declare permissions?: Permission[];

  @HasMany(() => User, { foreignKey: 'roleId', as: 'users' })
  declare users?: User[];

  @HasMany(() => HotelStaff, { foreignKey: 'roleId', as: 'hotelStaffs' })
  declare hotelStaffs?: HotelStaff[];
}
