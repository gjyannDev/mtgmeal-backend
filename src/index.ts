import "dotenv/config";
import express from "express";
import { NODE_ENV, PORT } from "./constants/env";
import mongoose from "mongoose";
import connectToMongoDataBase from "./config/db.connection";

const app = express();

app.listen(PORT, async () => {
  console.log(`Server listening on port ${PORT} in ${NODE_ENV} environment`);
  console.log(`Serving is running on http://localhost:${PORT}`);
  //Use to see if the model is already on the database
  console.log(mongoose.modelNames());

  await connectToMongoDataBase();
});
