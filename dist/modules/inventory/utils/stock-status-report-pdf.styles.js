"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStockStatusReportStyles = void 0;
const getStockStatusReportStyles = () => `
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html, body {
    width: 11.69in;
    font-family: Helvetica, Arial, sans-serif;
    font-size: 9px;
    color: #1a1a1a;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .page {
    width: 11.69in;
    min-height: 8.27in;
    padding: 0.4in 0.5in;
    page-break-after: always;
  }

  .page:last-child {
    page-break-after: auto;
  }

  /* ── Header ─────────────────────────────────────── */
  .report-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 2px solid #1a1a1a;
    padding-bottom: 10px;
    margin-bottom: 16px;
  }

  .report-header .left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .report-header .logo {
    height: 40px;
    width: auto;
  }

  .report-header .title-block h1 {
    font-size: 18px;
    font-weight: bold;
    letter-spacing: 0.5px;
  }

  .report-header .title-block p {
    font-size: 9px;
    color: #555;
    margin-top: 2px;
  }

  .report-header .right {
    text-align: right;
    font-size: 9px;
    color: #555;
  }

  .report-header .right .ref {
    font-size: 10px;
    font-weight: bold;
    color: #1a1a1a;
  }

  /* ── Summary Cards ──────────────────────────────── */
  .summary-row {
    display: flex;
    gap: 10px;
    margin-bottom: 18px;
  }

  .summary-card {
    flex: 1;
    border: 1px solid #ccc;
    padding: 8px 10px;
    text-align: center;
  }

  .summary-card .label {
    font-size: 7px;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #777;
    margin-bottom: 3px;
  }

  .summary-card .value {
    font-size: 13px;
    font-weight: bold;
  }

  /* ── Section Title ──────────────────────────────── */
  .section-title {
    font-size: 11px;
    font-weight: bold;
    margin-bottom: 6px;
    border-bottom: 1px solid #ddd;
    padding-bottom: 4px;
  }

  /* ── Tables ─────────────────────────────────────── */
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 18px;
    font-size: 8px;
  }

  table th {
    background-color: #1a1a1a;
    color: #fff;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    font-size: 7px;
    padding: 5px 6px;
    text-align: left;
    white-space: nowrap;
  }

  table td {
    padding: 4px 6px;
    border-bottom: 1px solid #eee;
    vertical-align: top;
  }

  table tr:nth-child(even) td {
    background-color: #f9f9f9;
  }

  .text-right {
    text-align: right;
  }

  .text-center {
    text-align: center;
  }

  .text-bold {
    font-weight: bold;
  }

  .expiry-warning {
    font-weight: bold;
    text-decoration: underline;
  }

  /* ── Flagged Note ───────────────────────────────── */
  .flagged-note {
    font-size: 9px;
    color: #555;
    margin-top: -12px;
    margin-bottom: 18px;
    padding-left: 4px;
  }

  /* ── Footer ─────────────────────────────────────── */
  .report-footer {
    display: flex;
    justify-content: space-between;
    border-top: 1px solid #ddd;
    padding-top: 8px;
    font-size: 7px;
    color: #999;
    margin-top: auto;
  }
`;
exports.getStockStatusReportStyles = getStockStatusReportStyles;
