import mongoose from "mongoose";
import { compareValue, hashValue } from "../../../utils/bcrypt";
import { UserRole } from "../types/user.types";

export interface IUser extends Document {
  userId: mongoose.Types.ObjectId;
  email: string;
  password: string;
  verified: boolean;
  role: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
  omitPassword(): Pick<IUser, "userId" | "email" | "verified" | "role" | "createdAt" | "updatedAt">
}

const userSchema = new mongoose.Schema<IUser>(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    verified: { type: Boolean, required: true, default: false },
    role: {
      type: String,
      require: true,
      enum: Object.values(UserRole),
      default: UserRole.Customer,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function (next) {
  //If not modified then don't continue hashing it
  if (!this.isModified("password")) {
    return next();
  }

  //This able to hashed the password using bcrypt
  this.password = await hashValue(this.password);
  next();
});

userSchema.methods.comparePassword = async function (val: string) {
  return compareValue(val, this.password);
};

userSchema.methods.omitPassword = function () {
  const user_data = this.toObject();
  delete user_data.password;

  return user_data
}

const UserModel = mongoose.model<IUser>("User", userSchema);

export default UserModel;
