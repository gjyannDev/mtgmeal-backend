"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CancellationReason = exports.CancellationRequestStatus = void 0;
// ============ Cancellation Request Status Enum ============
var CancellationRequestStatus;
(function (CancellationRequestStatus) {
    CancellationRequestStatus["Pending"] = "pending";
    CancellationRequestStatus["Approved"] = "approved";
    CancellationRequestStatus["Rejected"] = "rejected";
    CancellationRequestStatus["RefundFailed"] = "refund_failed";
})(CancellationRequestStatus || (exports.CancellationRequestStatus = CancellationRequestStatus = {}));
// ============ Cancellation Reason Enum ============
var CancellationReason;
(function (CancellationReason) {
    CancellationReason["ChangeOfPlans"] = "change_of_plans";
    CancellationReason["Unsatisfied"] = "unsatisfied";
    CancellationReason["TooExpensive"] = "too_expensive";
    CancellationReason["FoundBetterOption"] = "found_better_option";
    CancellationReason["PersonalReasons"] = "personal_reasons";
    CancellationReason["Other"] = "other";
})(CancellationReason || (exports.CancellationReason = CancellationReason = {}));
