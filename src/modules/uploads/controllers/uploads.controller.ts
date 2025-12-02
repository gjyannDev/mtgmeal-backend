import catchErrors from "../../../utils/catchError.utils";

export const uploadThumbnailsController = catchErrors(async (req, res) => {
  const files = req.files as Express.Multer.File[];

  const formatted = files.map((file) => ({
    url: `/uploads/${file.filename}`,
    originalName: file.originalname,
    mimeType: file.mimetype,
    sizeInKb: Math.round(file.size / 1024),
  }));

  return res.json(formatted);
});
