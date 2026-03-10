"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const bcrypt_utils_1 = require("../../../utils/bcrypt.utils");
const user_types_1 = require("../types/user.types");
const ai_recommendation_types_1 = require("../../ai-recommendation/types/ai-recommendation.types");
const HealthProfileSchema = new mongoose_1.Schema({
    height: { type: Number, required: true },
    weight: { type: Number, required: true },
    age: { type: Number, required: true },
    gender: {
        type: String,
        enum: Object.values(ai_recommendation_types_1.GenderEnum),
        required: true,
    },
    activityLevel: {
        type: String,
        enum: Object.values(ai_recommendation_types_1.ActivityLevelEnum),
        required: true,
    },
    fitnessGoal: {
        type: String,
        enum: Object.values(ai_recommendation_types_1.FitnessGoalEnum),
        required: true,
    },
    dietaryRestrictions: { type: String, default: "" },
    allergyTags: { type: [String], default: [] },
    dietaryFlags: { type: [String], default: [] },
    exclusionNotes: { type: String, default: "" },
}, { _id: false });
const userSchema = new mongoose_1.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    verified: { type: Boolean, required: true, default: false },
    role: {
        type: String,
        required: true,
        enum: Object.values(user_types_1.UserRole),
        default: user_types_1.UserRole.Customer,
    },
    healthProfile: {
        type: HealthProfileSchema,
        default: null,
    },
    onboardingCompleted: {
        type: Boolean,
        default: false,
    },
    lastLoginAt: {
        type: Date,
        default: null,
    },
    isAnonymized: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true,
});
userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) {
        return next();
    }
    this.password = await (0, bcrypt_utils_1.hashValue)(this.password);
    next();
});
userSchema.methods.comparePassword = async function (val) {
    return (0, bcrypt_utils_1.compareValue)(val, this.password);
};
userSchema.methods.omitPassword = function () {
    const { password, ...rest } = this.toObject();
    return rest;
};
const UserModel = mongoose_1.default.model("User", userSchema);
exports.default = UserModel;
