import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { formatCurrency, formatDate, PAYMENT_METHOD_LABELS } from '@/lib/utils';
import type { CurrencyCode, CurrencyFeeSummary, Receipt, School } from '@/types/database';

export function downloadCSV(filename: string, rows: Array<Record<string, unknown>>) {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function downloadExcel(filename: string, sheetName: string, rows: Array<Record<string, unknown>>) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function parseImportFile(file: File): Promise<Array<Record<string, string>>> {
  return new Promise((resolve, reject) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'csv') {
      Papa.parse<Record<string, string>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (res) => resolve(res.data),
        error: (err) => reject(err),
      });
    } else if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const wb = XLSX.read(data, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          resolve(XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '' }));
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read Excel file.'));
      reader.readAsArrayBuffer(file);
    } else {
      reject(new Error('Unsupported file format. Please upload a .csv, .xlsx, or .xls file.'));
    }
  });
}

export function generateTablePDF(
  school: School,
  title: string,
  subtitle: string,
  columns: string[],
  rows: (string | number)[][],
  filename: string,
) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(school.name, 14, 12);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${school.address ?? ''} ${school.city ?? ''}  •  ${school.phone ?? ''}`, 14, 19);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 38);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`${subtitle}  •  Generated ${new Date().toLocaleString()}`, 14, 44);

  autoTable(doc, {
    startY: 50,
    head: [columns],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function generateReceiptPDF(school: School, receipt: Receipt) {
  const s = receipt.snapshot;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Branded Header
  doc.setFillColor(15, 23, 42);
  doc.rect(14, 14, 182, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(school.name, 22, 26);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    [school.address, school.city, school.phone, school.email].filter(Boolean).join('  •  '),
    22,
    33,
  );

  doc.setFillColor(37, 99, 235);
  doc.rect(142, 20, 48, 12, 'F');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('OFFICIAL RECEIPT', 166, 27.5, { align: 'center' });

  // Receipt Meta Bar
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, 48, 182, 24, 2, 2, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8);
  doc.text('RECEIPT NUMBER', 20, 56);
  doc.text('PAYMENT DATE', 82, 56);
  doc.text('PAYMENT METHOD', 135, 56);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text(receipt.receipt_number, 20, 64);
  doc.text(formatDate(s.payment_date), 82, 64);
  doc.text(PAYMENT_METHOD_LABELS[s.payment_method] ?? s.payment_method, 135, 64);

  // Learner Details
  autoTable(doc, {
    startY: 80,
    theme: 'plain',
    styles: { fontSize: 9.5, cellPadding: 3 },
    columnStyles: { 0: { fontStyle: 'bold', textColor: [71, 85, 105], cellWidth: 55 } },
    body: [
      ['Learner Name', s.learner_name],
      ['Admission Number', s.admission_number],
      ['Class / Grade', `${s.class_name} (${s.grade_name})`],
      ['Academic Period', `${s.term_name} • ${s.academic_year_name}`],
      ['Payer Name', s.payer_name || '—'],
      ['Transaction Reference', s.transaction_reference || '—'],
      ['Fee Allocation', s.fee_allocation_label || 'General School Fees Account'],
    ],
    margin: { left: 16, right: 16 },
  });

  const afterTableY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Amount Box (single currency!)
  doc.setDrawColor(191, 219, 254);
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(14, afterTableY, 182, 32, 2, 2, 'FD');

  doc.setTextColor(30, 64, 175);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text(`AMOUNT RECEIVED (${s.currency})`, 22, afterTableY + 10);
  doc.text(`OUTSTANDING BALANCE (${s.currency})`, 122, afterTableY + 10);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(18);
  doc.text(formatCurrency(s.amount, s.currency), 22, afterTableY + 23);
  doc.setTextColor(s.balance_after_payment > 0 ? 180 : 21, s.balance_after_payment > 0 ? 83 : 128, s.balance_after_payment > 0 ? 9 : 61);
  doc.text(formatCurrency(s.balance_after_payment, s.currency), 122, afterTableY + 23);

  // Conversion note if applicable
  let footY = afterTableY + 46;
  if (s.exchange_rate_used && s.original_currency && s.original_currency !== s.currency) {
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Original payment: ${formatCurrency(s.original_amount ?? s.amount, s.original_currency)} at recorded rate ${s.exchange_rate_used}.`,
      16,
      footY,
    );
    footY += 8;
  }

  // Authorized Signature Block
  doc.setDrawColor(203, 213, 225);
  doc.line(16, footY + 14, 88, footY + 14);
  doc.line(122, footY + 14, 194, footY + 14);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Issued by: ${s.authorized_staff}`, 16, footY + 20);
  doc.text('School Stamp / Signature', 122, footY + 20);

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'This is an official computer-generated receipt issued by WallFlex School Management System.',
    105,
    footY + 34,
    { align: 'center' },
  );

  doc.save(`${receipt.receipt_number}.pdf`);
}

export function generateFeeStatementPDF(
  school: School,
  learnerName: string,
  admissionNumber: string,
  className: string,
  currency: CurrencyCode,
  summary: CurrencyFeeSummary,
  rows: Array<{ date: string; ref: string; description: string; debit: string; credit: string }>,
) {
  const doc = new jsPDF();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(school.name, 14, 12);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Learner Fee Statement (${currency}) — Strictly single-currency account`, 14, 19);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text(`Learner: ${learnerName} (${admissionNumber})   •   Class: ${className}`, 14, 36);
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Prev Balance: ${formatCurrency(summary.previous_balance, currency)}   |   Charges: ${formatCurrency(summary.total_charged, currency)}   |   Paid: ${formatCurrency(summary.total_paid, currency)}   |   Credits: ${formatCurrency(summary.total_credits, currency)}   |   Balance: ${formatCurrency(summary.outstanding_balance, currency)}`,
    14,
    43,
  );

  autoTable(doc, {
    startY: 49,
    head: [['Date', 'Reference', 'Description', `Debit (${currency})`, `Credit (${currency})`]],
    body: rows.map((r) => [r.date, r.ref, r.description, r.debit, r.credit]),
    headStyles: { fillColor: [37, 99, 235], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
  });

  doc.save(`Fee_Statement_${admissionNumber}_${currency}.pdf`);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
