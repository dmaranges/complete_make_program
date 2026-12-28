import { MongoClient } from "mongodb";

export const createMongoClient = (uri) => new MongoClient(uri);

export const initializePlanning = async (db) => {
  await db.command({ ping: 1 });
  await Promise.all([
    db.collection("cycles").createIndex({ scoutGroupNumber: 1, branchId: 1, startDate: 1 }),
    db.collection("schedules").createIndex({ cycleId: 1, scoutGroupNumber: 1, date: 1 }),
    db.collection("activityComments").createIndex({ scheduleId: 1, activityId: 1, createdAt: 1 }),
  ]);
};
