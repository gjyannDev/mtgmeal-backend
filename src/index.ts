import cookieParser from "cookie-parser";
import cors from "cors";
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import connectToMongoDataBase from "./config/db.connection";
import { APP_ORIGIN, NODE_ENV, PORT } from "./constants/env";
import { OK } from "./constants/http";
import errorHandler from "./middleware/error.middleware";
import authRouter from "./modules/user-management/routers/auth.routes";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: APP_ORIGIN,
    credentials: true,
  })
);
app.use(cookieParser());

app.get("/", (req, res) => {
  return res.status(OK).json({
    status: "Good",
  });
});

app.use("/auth", authRouter);

app.use(errorHandler);

app.listen(PORT, async () => {
  console.log(`Server listening on port ${PORT} in ${NODE_ENV} environment`);
  console.log(`Serving is running on http://localhost:${PORT}`);
  //Use to see if the model is already on the database
  console.log(mongoose.modelNames());

  await connectToMongoDataBase();
});
