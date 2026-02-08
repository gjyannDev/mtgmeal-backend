"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockAlertCategoryEnum = exports.UnitEnum = void 0;
var UnitEnum;
(function (UnitEnum) {
    UnitEnum["Kilogram"] = "kg";
    UnitEnum["Gram"] = "g";
    UnitEnum["Piece"] = "pc";
    UnitEnum["Liter"] = "L";
    UnitEnum["Milliliter"] = "ml";
})(UnitEnum || (exports.UnitEnum = UnitEnum = {}));
var StockAlertCategoryEnum;
(function (StockAlertCategoryEnum) {
    StockAlertCategoryEnum["OutOfStock"] = "outOfStock";
    StockAlertCategoryEnum["LowsStock"] = "lowStock";
    StockAlertCategoryEnum["ReorderNeeded"] = "reorderNeeded";
})(StockAlertCategoryEnum || (exports.StockAlertCategoryEnum = StockAlertCategoryEnum = {}));
