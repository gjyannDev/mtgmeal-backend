import mongoose, { Schema } from "mongoose";
import { compareValue, hashValue } from "../../../utils/bcrypt.utils";
import { IUserDocument, IUserModel, UserRole } from "../types/user.types";

const userSchema = new Schema<IUserDocument, IUserModel>(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    verified: { type: Boolean, required: true, default: false },
    role: {
      type: String,
      required: true, // fix: 'required', not 'require'
      enum: Object.values(UserRole),
      default: UserRole.Customer,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre<IUserDocument>("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }

  this.password = await hashValue(this.password);
  next();
});

userSchema.methods.comparePassword = async function (val: string) {
  return compareValue(val, this.password);
};

userSchema.methods.omitPassword = function () {
  const { password, ...rest } = this.toObject();
  return rest;
};

const UserModel = mongoose.model<IUserDocument, IUserModel>("User", userSchema);

export default UserModel;
