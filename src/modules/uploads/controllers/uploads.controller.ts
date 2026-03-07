import { uploadFilesToCloudinary } from "@/utils/cloudinary.utils";
import { GATEWAY_TIMEOUT, BAD_REQUEST } from "@/constants/httpStatusCode";
import AppError from "@/utils/appError.utils";
import appAssert from "@/utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";

export const uploadThumbnailsController = catchErrors(async (req, res) => {
  const files = req.files as Express.Multer.File[];

  appAssert(files?.length > 0, BAD_REQUEST, "No files provided");

  try {
    const formatted = await uploadFilesToCloudinary(files, {
      folder: "mtgmeal/thumbnails",
    });
    return res.json(formatted);
  } catch (error: any) {
    if (error?.name === "TimeoutError" || error?.http_code === 499) {
      throw new AppError(
        GATEWAY_TIMEOUT,
        "Upload timed out. Please check your connection and try again.",
      );
    }
    throw error;
  }
});
