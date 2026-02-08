"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = require("../../../utils/multer");
const uploads_controller_1 = require("../controllers/uploads.controller");
const uploadRouter = (0, express_1.Router)();
uploadRouter.post("/thumbnails", multer_1.upload.array("thumbnails"), uploads_controller_1.uploadThumbnailsController);
exports.default = uploadRouter;
