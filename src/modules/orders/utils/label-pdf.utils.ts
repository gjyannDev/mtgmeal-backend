import PDFDocument from "pdfkit";
import { LabelData } from "../types/delivery-label.types";

const POINTS_PER_INCH = 72;
const PAGE_WIDTH = 8.5 * POINTS_PER_INCH;
const PAGE_HEIGHT = 11 * POINTS_PER_INCH;
const LABEL_WIDTH = 8 * POINTS_PER_INCH;
const LABEL_HEIGHT = 4 * POINTS_PER_INCH;
const MARGIN = 0.25 * POINTS_PER_INCH;
const LABELS_PER_PAGE = 3;

/**
 * Generates a PDF document containing delivery labels.
 * Layout: Letter size paper (8.5" x 11") with 3 labels per page (each 4" x 6").
 * Labels are arranged vertically, centered horizontally on the page.
 *
 * Each label contains:
 * - QR code (top-left) for rider scanning
 * - Delivery date and window (top-right)
 * - Customer name and phone
 * - Full delivery address
 * - Order count and special instructions
 * - Task ID (bottom, small text for reference)
 *
 * Returns a PDF buffer that can be sent as response or saved to file.
 */
export const generateLabelsPdf = async (
  labels: LabelData[],
): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "LETTER",
        margin: 0,
        autoFirstPage: false,
      });

      const chunks: Buffer[] = [];

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      for (let i = 0; i < labels.length; i++) {
        const labelIndex = i % LABELS_PER_PAGE;

        if (labelIndex === 0) {
          doc.addPage();
        }

        const label = labels[i];
        const xOffset = (PAGE_WIDTH - LABEL_WIDTH) / 2;
        const yOffset = labelIndex * LABEL_HEIGHT + MARGIN;

        drawLabel(doc, label, xOffset, yOffset);
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Draws a single delivery label at the specified position.
 * Includes border, QR code, customer info, address, and order details.
 */
const drawLabel = (
  doc: PDFKit.PDFDocument,
  label: LabelData,
  x: number,
  y: number,
): void => {
  const innerWidth = LABEL_WIDTH - MARGIN * 2;
  const innerX = x + MARGIN;
  const innerY = y + MARGIN;

  doc
    .rect(x, y, LABEL_WIDTH, LABEL_HEIGHT - MARGIN)
    .lineWidth(1)
    .stroke("#cccccc");

  doc
    .rect(x + 2, y + 2, LABEL_WIDTH - 4, LABEL_HEIGHT - MARGIN - 4)
    .dash(3, { space: 3 })
    .stroke("#eeeeee");
  doc.undash();

  const qrSize = 120;
  const qrX = innerX + 10;
  const qrY = innerY + 10;

  if (label.qrCodeDataUrl) {
    const base64Data = label.qrCodeDataUrl.replace(
      /^data:image\/png;base64,/,
      "",
    );
    doc.image(Buffer.from(base64Data, "base64"), qrX, qrY, {
      width: qrSize,
      height: qrSize,
    });
  }

  const textX = qrX + qrSize + 15;
  const textWidth = innerWidth - qrSize - 35;

  doc
    .font("Helvetica-Bold")
    .fontSize(14)
    .fillColor("#000000")
    .text(label.deliveryWindow, textX, qrY + 5, {
      width: textWidth,
      align: "right",
    });

  doc
    .font("Helvetica")
    .fontSize(11)
    .fillColor("#444444")
    .text(formatDate(label.deliveryDate), textX, qrY + 25, {
      width: textWidth,
      align: "right",
    });

  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor("#666666")
    .text(label.deliveryArea.toUpperCase(), textX, qrY + 45, {
      width: textWidth,
      align: "right",
    });

  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor("#888888")
    .text(
      `${label.orderCount} ORDER${label.orderCount > 1 ? "S" : ""}`,
      textX,
      qrY + 70,
      {
        width: textWidth,
        align: "right",
      },
    );

  const customerSectionY = qrY + qrSize + 20;

  doc
    .moveTo(innerX, customerSectionY - 10)
    .lineTo(innerX + innerWidth, customerSectionY - 10)
    .lineWidth(0.5)
    .stroke("#dddddd");

  doc
    .font("Helvetica-Bold")
    .fontSize(16)
    .fillColor("#000000")
    .text(label.customerName.toUpperCase(), innerX, customerSectionY, {
      width: innerWidth,
    });

  doc
    .font("Helvetica")
    .fontSize(12)
    .fillColor("#444444")
    .text(label.customerPhone, innerX, customerSectionY + 22, {
      width: innerWidth,
    });

  const addressY = customerSectionY + 50;

  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor("#888888")
    .text("DELIVERY ADDRESS", innerX, addressY, { width: innerWidth });

  doc
    .font("Helvetica")
    .fontSize(12)
    .fillColor("#000000")
    .text(label.deliveryAddress.line1, innerX, addressY + 15, {
      width: innerWidth,
    });

  let currentY = addressY + 30;

  if (label.deliveryAddress.line2) {
    doc.text(label.deliveryAddress.line2, innerX, currentY, {
      width: innerWidth,
    });
    currentY += 15;
  }

  const cityStateZip = [
    label.deliveryAddress.city,
    label.deliveryAddress.state,
    label.deliveryAddress.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  doc.text(cityStateZip, innerX, currentY, { width: innerWidth });
  currentY += 25;

  if (label.specialInstructions) {
    doc
      .moveTo(innerX, currentY)
      .lineTo(innerX + innerWidth, currentY)
      .lineWidth(0.5)
      .stroke("#dddddd");

    currentY += 10;

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor("#cc0000")
      .text("SPECIAL INSTRUCTIONS:", innerX, currentY, { width: innerWidth });

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#333333")
      .text(label.specialInstructions, innerX, currentY + 12, {
        width: innerWidth,
        height: 40,
        ellipsis: true,
      });
  }

  const footerY = y + LABEL_HEIGHT - MARGIN - 30;

  doc
    .moveTo(innerX, footerY - 5)
    .lineTo(innerX + innerWidth, footerY - 5)
    .lineWidth(0.5)
    .stroke("#dddddd");

  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor("#999999")
    .text(`Task: ${label.taskId.slice(-8).toUpperCase()}`, innerX, footerY, {
      width: innerWidth,
      align: "center",
    });
};

/**
 * Formats a YYYY-MM-DD date string to a human-readable format.
 * Example: "2026-01-19" -> "January 19, 2026"
 */
const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};
