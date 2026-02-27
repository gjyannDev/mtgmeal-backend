"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllergyReportStyles = getAllergyReportStyles;
/**
 * CSS styles for the Daily Allergy Exclusion Sheet PDF.
 * Designed for Letter size (8.5 x 11 in), black-and-white safe,
 * with clear hierarchy and generous spacing.
 */
function getAllergyReportStyles() {
    return `
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
      font-size: 11pt;
      color: #000;
      line-height: 1.4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .page {
      width: 8.5in;
      min-height: 11in;
      padding: 0.5in 0.6in;
      page-break-after: always;
    }

    .page:last-child {
      page-break-after: auto;
    }

    .page-break {
      page-break-before: always;
    }

    /* ===== Header ===== */
    .report-header {
      text-align: center;
      margin-bottom: 20px;
      padding-bottom: 12px;
      border-bottom: 2px solid #000;
    }

    .report-title {
      font-size: 18pt;
      font-weight: 700;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
    }

    .report-subtitle {
      font-size: 10pt;
      color: #444;
    }

    /* ===== Window Group ===== */
    .window-group {
      margin-bottom: 16px;
    }

    .window-header {
      font-size: 13pt;
      font-weight: 700;
      background: #000;
      color: #fff;
      padding: 6px 12px;
      margin-bottom: 10px;
      letter-spacing: 0.5px;
    }

    /* ===== Customer Card ===== */
    .customer-card {
      border: 1.5px solid #000;
      border-radius: 4px;
      margin-bottom: 12px;
      page-break-inside: avoid;
    }

    .customer-header {
      background: #e8e8e8;
      padding: 8px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #000;
    }

    .customer-name {
      font-size: 12pt;
      font-weight: 700;
    }

    .customer-meta {
      font-size: 9pt;
      color: #333;
    }

    .customer-body {
      padding: 10px 12px;
    }

    /* ===== Meal Row ===== */
    .meal-section {
      margin-bottom: 10px;
    }

    .meal-section:last-child {
      margin-bottom: 0;
    }

    .meal-name-row {
      font-weight: 600;
      font-size: 11pt;
      margin-bottom: 4px;
      padding: 4px 0;
      border-bottom: 1px dashed #999;
    }

    .slot-label {
      font-size: 9pt;
      font-weight: 400;
      color: #555;
      text-transform: uppercase;
      margin-right: 8px;
    }

    /* ===== Exclusion List ===== */
    .exclusion-label {
      font-size: 10pt;
      font-weight: 700;
      color: #000;
      margin-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .exclusion-list {
      list-style: none;
      padding: 0;
    }

    .exclusion-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 0 4px 8px;
      font-size: 11pt;
    }

    .checkbox {
      display: inline-block;
      width: 16px;
      height: 16px;
      border: 1.5px solid #000;
      border-radius: 2px;
      flex-shrink: 0;
    }

    .allergen-tag {
      font-size: 9pt;
      color: #555;
      font-style: italic;
    }

    /* ===== Notes ===== */
    .notes-section {
      margin-top: 8px;
      padding-top: 6px;
      border-top: 1px solid #ccc;
    }

    .notes-label {
      font-size: 9pt;
      font-weight: 600;
      color: #333;
      text-transform: uppercase;
    }

    .notes-text {
      font-size: 9pt;
      color: #444;
      font-style: italic;
    }

    /* ===== Empty State ===== */
    .empty-state {
      text-align: center;
      padding: 60px 20px;
      font-size: 14pt;
      color: #666;
    }

    /* ===== Footer ===== */
    .page-footer {
      margin-top: 20px;
      padding-top: 8px;
      border-top: 1px solid #999;
      font-size: 8pt;
      color: #888;
      text-align: center;
    }
  `;
}
