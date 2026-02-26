"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStyles = void 0;
const getStyles = () => `
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html, body {
    width: 8.5in;
    font-family: Helvetica, Arial, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .page {
    width: 8.5in;
    height: 11in;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    padding-top: 0.18in;
  }

  .page-break {
    page-break-before: always;
  }

  /* ── Label card ───────────────────────────────────────────── */
  .label {
    width: 8in;
    border: 1px solid #cccccc;
    border-radius: 4px;
    margin-bottom: 0.12in;
    overflow: hidden;
  }

  /* ── TOP HEADER STRIP ─────────────────────────────────────── */
  .label-header {
    display: flex;
    align-items: center;
    padding: 10px 14px;
    border-bottom: 1px solid #e0e0e0;
    gap: 12px;
  }

  .logo-area {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .logo-img {
    max-height: 124px;
    max-width: 124px;
    object-fit: contain;
  }

  .logo-placeholder {
    width: 52px;
    height: 52px;
    border: 1px solid #cccccc;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    color: #999999;
  }

  .logo-brand-name {
    font-size: 18px;
    font-weight: bold;
    color: #111111;
  }

  .logo-brand-name span {
    color: #e53e3e;
  }

  .meal-plan-title {
    flex: 1;
    text-align: center;
    font-size: 22px;
    font-weight: bold;
    color: #111111;
    letter-spacing: 0.02em;
  }

  .header-badge-area {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border-left: 2px solid #cccccc;
    padding-left: 14px;
    min-width: 52px;
  }

  .route-badge-large {
    font-size: 36px;
    font-weight: bold;
    color: #e53e3e;
    line-height: 1;
  }

  .bag-count {
    font-size: 14px;
    font-weight: bold;
    color: #333333;
  }

  /* ── CUSTOMER SECTION ─────────────────────────────────────── */
  .label-customer {
    display: flex;
    padding: 12px 14px;
    border-bottom: 1px solid #e0e0e0;
    gap: 12px;
  }

  .customer-left {
    flex: 1;
    min-width: 0;
  }

  .customer-right {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: flex-start;
    gap: 8px;
  }

  .customer-name {
    font-size: 26px;
    font-weight: bold;
    color: #111111;
    margin-bottom: 4px;
  }

  .address-line {
    font-size: 13px;
    color: #333333;
    line-height: 1.4;
  }

  .customer-notes-label {
    font-size: 12px;
    font-weight: bold;
    color: #999999;
    margin-top: 10px;
    margin-bottom: 3px;
  }

  .customer-notes-text {
    font-size: 13px;
    color: #333333;
    line-height: 1.45;
  }

  .delivery-date-text {
    font-size: 18px;
    font-weight: bold;
    color: #111111;
    text-align: right;
  }

  .delivery-window-badge {
    font-size: 18px;
    font-weight: bold;
    color: #e53e3e;
    text-align: right;
  }

  .qr-img {
    width: 120px;
    height: 120px;
  }

  /* ── MEALS SECTION ────────────────────────────────────────── */
  .label-meals {
    display: flex;
    border-bottom: 1px solid #e0e0e0;
  }

  .meals-list {
    flex: 1;
    padding: 8px 14px;
    border-right: 1px solid #e0e0e0;
  }

  .meal-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 6px 0;
    border-bottom: 0.5px solid #f0f0f0;
  }

  .meal-row:last-child {
    border-bottom: none;
  }

  .meal-name {
    font-size: 13px;
    font-weight: bold;
    color: #111111;
    flex-shrink: 0;
    margin-right: 10px;
  }

  .meal-macros {
    font-size: 13px;
    color: #555555;
    white-space: nowrap;
  }

  .meal-macros b {
    color: #111111;
  }

  /* ── TOTALS PANEL ─────────────────────────────────────────── */
  .totals-panel {
    flex-shrink: 0;
    width: 150px;
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    justify-content: center;
  }

  .total-item {
    display: flex;
    flex-direction: column;
  }

  .total-value {
    font-size: 20px;
    font-weight: bold;
    color: #111111;
    line-height: 1.1;
  }

  .total-label {
    font-size: 10px;
    color: #999999;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  /* ── FOOTER ───────────────────────────────────────────────── */
  .label-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 14px;
  }

  .allergy-warning {
    font-size: 12px;
    color: #333333;
  }

  .allergy-warning b {
    color: #e53e3e;
  }

  .footer-brand {
    font-size: 12px;
    font-weight: bold;
    color: #333333;
  }
`;
exports.getStyles = getStyles;
