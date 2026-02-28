import { uploadFilesToCloudinary } from "@/utils/cloudinary.utils";
import catchErrors from "../../../utils/catchError.utils";

export const uploadThumbnailsController = catchErrors(async (req, res) => {
  const files = req.files as Express.Multer.File[];

  const formatted = await uploadFilesToCloudinary(files, {
    folder: "mtgmeal/thumbnails",
  });

  return res.json(formatted);
});
