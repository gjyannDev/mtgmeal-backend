"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FitnessGoalEnum = exports.ActivityLevelEnum = exports.GenderEnum = void 0;
// Health Profile Types
var GenderEnum;
(function (GenderEnum) {
    GenderEnum["Male"] = "male";
    GenderEnum["Female"] = "female";
    GenderEnum["Other"] = "other";
})(GenderEnum || (exports.GenderEnum = GenderEnum = {}));
var ActivityLevelEnum;
(function (ActivityLevelEnum) {
    ActivityLevelEnum["Sedentary"] = "sedentary";
    ActivityLevelEnum["LightlyActive"] = "lightly_active";
    ActivityLevelEnum["ModeratelyActive"] = "moderately_active";
    ActivityLevelEnum["VeryActive"] = "very_active";
    ActivityLevelEnum["ExtraActive"] = "extra_active";
})(ActivityLevelEnum || (exports.ActivityLevelEnum = ActivityLevelEnum = {}));
var FitnessGoalEnum;
(function (FitnessGoalEnum) {
    FitnessGoalEnum["WeightLoss"] = "weight_loss";
    FitnessGoalEnum["MuscleGain"] = "muscle_gain";
    FitnessGoalEnum["Maintenance"] = "maintenance";
    FitnessGoalEnum["ImproveHealth"] = "improve_health";
    FitnessGoalEnum["IncreaseEnergy"] = "increase_energy";
})(FitnessGoalEnum || (exports.FitnessGoalEnum = FitnessGoalEnum = {}));
