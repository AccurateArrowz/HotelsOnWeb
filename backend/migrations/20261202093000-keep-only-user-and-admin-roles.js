'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      // 1. Rename role id 1 ('customer') to 'user'
      await queryInterface.sequelize.query(
        `
        UPDATE "Roles"
        SET key = 'user',
            label = 'User',
            "updatedAt" = NOW()
        WHERE id = 1;
        `,
        { transaction }
      );

      // 2. Reassign any users with removed roles (3, 4, 5) to roleId 1 ('user')
      await queryInterface.sequelize.query(
        `
        UPDATE "Users"
        SET "roleId" = 1,
            "updatedAt" = NOW()
        WHERE "roleId" NOT IN (1, 2);
        `,
        { transaction }
      );

      // 3. Remove rows referencing removed roles from tables with ON DELETE RESTRICT
      await queryInterface.sequelize.query(
        `
        DO $$
        BEGIN
          IF to_regclass('"HotelStaff"') IS NOT NULL THEN
            DELETE FROM "HotelStaff" WHERE "roleId" NOT IN (1, 2);
          END IF;

          IF to_regclass('"HotelStaffs"') IS NOT NULL THEN
            DELETE FROM "HotelStaffs" WHERE "roleId" NOT IN (1, 2);
          END IF;

          IF to_regclass('"StaffInvitations"') IS NOT NULL THEN
            DELETE FROM "StaffInvitations" WHERE "roleId" NOT IN (1, 2);
          END IF;

          IF to_regclass('"RolePermissions"') IS NOT NULL THEN
            DELETE FROM "RolePermissions" WHERE "roleId" NOT IN (1, 2);
          END IF;
        END $$;
        `,
        { transaction }
      );

      // 4. Drop trigger/function enforcing 'owner' role on HotelOwners
      await queryInterface.sequelize.query(
        `
        DROP TRIGGER IF EXISTS trg_enforce_hotel_owner_role ON "HotelOwners";
        DROP FUNCTION IF EXISTS enforce_hotel_owner_role();
        `,
        { transaction }
      );

      // 5. Delete all roles other than id 1 ('user') and id 2 ('admin')
      await queryInterface.sequelize.query(
        `
        DELETE FROM "Roles"
        WHERE id NOT IN (1, 2);
        `,
        { transaction }
      );
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const roleColumns = await queryInterface.describeTable('Roles', { transaction });
      const hasScope = Boolean(roleColumns.scope);

      // 1. Rename role id 1 back to 'customer'
      await queryInterface.sequelize.query(
        `
        UPDATE "Roles"
        SET key = 'customer',
            label = 'Customer',
            "updatedAt" = NOW()
        WHERE id = 1;
        `,
        { transaction }
      );

      // 2. Re-insert the removed hotel-scoped roles
      await queryInterface.sequelize.query(
        `
        INSERT INTO "Roles"(id, key, label${hasScope ? ', scope' : ''}, "createdAt", "updatedAt") VALUES
          (3, 'owner', 'Owner'${hasScope ? ", 'hotel'" : ''}, NOW(), NOW()),
          (4, 'manager', 'Manager'${hasScope ? ", 'hotel'" : ''}, NOW(), NOW()),
          (5, 'receptionist', 'Receptionist'${hasScope ? ", 'hotel'" : ''}, NOW(), NOW())
        ON CONFLICT (key) DO NOTHING;
        `,
        { transaction }
      );
    });
  },
};
