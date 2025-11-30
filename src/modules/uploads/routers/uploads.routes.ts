import { Router } from "express";
import { upload } from "../../../utils/multer";
import { uploadThumbnailsController } from "../controllers/uploads.controller";

const uploadRouter = Router();

uploadRouter.post(
  "/thumbnails",
  upload.array("thumbnails"),
  uploadThumbnailsController
);

export default uploadRouter;
