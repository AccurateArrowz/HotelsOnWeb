'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('HotelRequests', 'businessRegistrationNumber', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: '',
    });

    // Remove the temporary default so future inserts must provide a value
    await queryInterface.changeColumn('HotelRequests', 'businessRegistrationNumber', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  },

  async down(queryInterface, _Sequelize) {
    await queryInterface.removeColumn('HotelRequests', 'businessRegistrationNumber');
  },
};
