'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Mark existing users as verified so legacy/seeded accounts are not locked out.
      await queryInterface.addColumn(
        'Users',
        'isEmailVerified',
        {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
        { transaction }
      );

      await queryInterface.changeColumn(
        'Users',
        'isEmailVerified',
        {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'Users',
        'emailVerifiedAt',
        {
          type: Sequelize.DATE,
          allowNull: true,
        },
        { transaction }
      );

      await queryInterface.sequelize.query(
        'UPDATE "Users" SET "emailVerifiedAt" = COALESCE("createdAt", NOW()) WHERE "isEmailVerified" = true;',
        { transaction }
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeColumn('Users', 'emailVerifiedAt', { transaction });
      await queryInterface.removeColumn('Users', 'isEmailVerified', { transaction });
    });
  },
};
