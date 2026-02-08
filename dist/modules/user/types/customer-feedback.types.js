"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeedbackCategory = exports.FeedbackStatus = void 0;
var FeedbackStatus;
(function (FeedbackStatus) {
    FeedbackStatus["New"] = "new";
    FeedbackStatus["Read"] = "read";
    FeedbackStatus["Resolved"] = "resolved";
})(FeedbackStatus || (exports.FeedbackStatus = FeedbackStatus = {}));
var FeedbackCategory;
(function (FeedbackCategory) {
    FeedbackCategory["General"] = "general";
    FeedbackCategory["Support"] = "support";
    FeedbackCategory["Complaint"] = "complaint";
    FeedbackCategory["Suggestion"] = "suggestion";
    FeedbackCategory["Other"] = "other";
})(FeedbackCategory || (exports.FeedbackCategory = FeedbackCategory = {}));
