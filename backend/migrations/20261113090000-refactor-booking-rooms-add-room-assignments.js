'use strict';

/**
 * Refactor BookingRooms to store one reservation line per room type and keep
 * physical room selection in RoomAssignments. Existing rows become quantity-1
 * reservation lines with an assignment to their previously selected room.
 */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Fail clearly rather than silently losing existing associations if old
      // rows reference missing rooms or have no room type to migrate.
      await queryInterface.sequelize.query(`
        DO $$
        BEGIN
          IF EXISTS (
            SELECT 1
            FROM "BookingRooms" br
            LEFT JOIN "Rooms" r ON r.id = br."roomId"
            WHERE r.id IS NULL OR COALESCE(br."roomTypeId", r."roomTypeId") IS NULL
          ) THEN
            RAISE EXCEPTION 'Cannot migrate BookingRooms: a row has no valid room or room type';
          END IF;
        END $$;
      `, { transaction });

      await queryInterface.sequelize.query(`
        CREATE TABLE "RoomAssignments" (
          id SERIAL PRIMARY KEY,
          "bookingRoomId" INTEGER NOT NULL REFERENCES "BookingRooms"(id) ON UPDATE CASCADE ON DELETE CASCADE,
          "roomId" INTEGER NOT NULL REFERENCES "Rooms"(id) ON UPDATE CASCADE ON DELETE CASCADE,
          "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT "RoomAssignments_bookingRoomId_roomId_key" UNIQUE ("bookingRoomId", "roomId")
        );
      `, { transaction });

      await queryInterface.sequelize.query(`
        INSERT INTO "RoomAssignments" ("bookingRoomId", "roomId", "createdAt", "updatedAt")
        SELECT br.id, br."roomId", COALESCE(br."createdAt", NOW()), COALESCE(br."updatedAt", NOW())
        FROM "BookingRooms" br;

        ALTER TABLE "BookingRooms"
          ADD COLUMN "quantity" INTEGER NOT NULL DEFAULT 1;

        UPDATE "BookingRooms" br
        SET "roomTypeId" = r."roomTypeId"
        FROM "Rooms" r
        WHERE r.id = br."roomId" AND br."roomTypeId" IS NULL;

        ALTER TABLE "BookingRooms"
          ALTER COLUMN "roomTypeId" SET NOT NULL;

        ALTER TABLE "BookingRooms"
          DROP CONSTRAINT IF EXISTS "BookingRooms_roomId_fkey",
          DROP COLUMN "roomId";
      `, { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      // A quantity greater than its assigned-room count cannot be represented
      // by the old one-row-per-room schema, so refuse a lossy rollback.
      await queryInterface.sequelize.query(`
        DO $$
        BEGIN
          IF EXISTS (
            SELECT 1
            FROM "BookingRooms" br
            LEFT JOIN "RoomAssignments" ra ON ra."bookingRoomId" = br.id
            GROUP BY br.id, br."quantity"
            HAVING COUNT(ra.id) <> br."quantity"
          ) THEN
            RAISE EXCEPTION 'Cannot roll back BookingRooms: assignments do not match quantity';
          END IF;
        END $$;
      `, { transaction });

      await queryInterface.sequelize.query(`
        ALTER TABLE "BookingRooms"
          ADD COLUMN "roomId" INTEGER;

        UPDATE "BookingRooms" br
        SET "roomId" = ra."roomId"
        FROM "RoomAssignments" ra
        WHERE ra."bookingRoomId" = br.id;

        ALTER TABLE "BookingRooms"
          ALTER COLUMN "roomId" SET NOT NULL,
          ADD CONSTRAINT "BookingRooms_roomId_fkey"
            FOREIGN KEY ("roomId") REFERENCES "Rooms"(id)
            ON UPDATE CASCADE ON DELETE CASCADE,
          DROP COLUMN "quantity";

        DROP TABLE "RoomAssignments";
      `, { transaction });
    });
  },
};
