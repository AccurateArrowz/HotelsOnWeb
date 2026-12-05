'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('OtpCodes', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      purpose: {
        type: Sequelize.ENUM('EMAIL_VERIFICATION', 'PASSWORD_RESET'),
        allowNull: false,
      },
      codeHash: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      payload: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      attempts: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      expiresAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      consumedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    await queryInterface.addIndex('OtpCodes', ['email', 'purpose'], {
      name: 'otp_codes_email_purpose_idx',
    });

    await queryInterface.addIndex('OtpCodes', ['expiresAt'], {
      name: 'otp_codes_expires_at_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('OtpCodes');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_OtpCodes_purpose";');
  },
};
