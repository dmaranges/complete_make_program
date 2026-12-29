db.getSiblingDB("make_program").createUser({
  user: "make_program",
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [{ role: "readWrite", db: "make_program" }],
});
