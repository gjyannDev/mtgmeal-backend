"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QrScanAction = exports.LabelTokenStatus = void 0;
// ============ Delivery Label Token Status ============
var LabelTokenStatus;
(function (LabelTokenStatus) {
    LabelTokenStatus["Active"] = "active";
    LabelTokenStatus["Used"] = "used";
    LabelTokenStatus["Expired"] = "expired";
})(LabelTokenStatus || (exports.LabelTokenStatus = LabelTokenStatus = {}));
// ============ QR Scan Action Types ============
var QrScanAction;
(function (QrScanAction) {
    QrScanAction["View"] = "view";
    QrScanAction["StatusUpdate"] = "status_update";
})(QrScanAction || (exports.QrScanAction = QrScanAction = {}));
