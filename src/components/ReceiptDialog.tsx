import React from 'react';
import { Download, Printer } from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { generateReceiptPDF } from '@/lib/exports';
import { formatCurrency, formatDate, PAYMENT_METHOD_LABELS } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Receipt } from '@/types/database';

export function ReceiptDialog({
  receipt,
  open,
  onOpenChange,
}: {
  receipt: Receipt | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { school } = useDb();
  if (!receipt) return null;
  const s = receipt.snapshot;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader className="no-print">
          <DialogTitle>Official Payment Receipt — {receipt.receipt_number}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white print-shadow-none">
            {/* School Banner */}
            <div className="bg-slate-900 text-white px-6 py-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold tracking-tight">{school.name}</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {[school.address, school.city, school.phone].filter(Boolean).join(' • ')}
                </p>
              </div>
              <span className="shrink-0 rounded-md bg-blue-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
                Official Receipt
              </span>
            </div>

            {/* Meta Grid */}
            <div className="grid grid-cols-3 gap-4 px-6 py-3.5 bg-slate-50 border-b border-slate-200 text-xs">
              <div>
                <div className="text-[10px] font-semibold uppercase text-slate-500">Receipt No.</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5">{receipt.receipt_number}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-slate-500">Payment Date</div>
                <div className="font-semibold text-slate-900 mt-0.5">{formatDate(s.payment_date)}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-slate-500">Method</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {PAYMENT_METHOD_LABELS[s.payment_method] ?? s.payment_method}
                </div>
              </div>
            </div>

            {/* Details */}
            <div className="px-6 py-4 space-y-2 text-xs">
              {[
                ['Learner Name', s.learner_name],
                ['Admission Number', s.admission_number],
                ['Class / Grade', `${s.class_name} (${s.grade_name})`],
                ['Academic Period', `${s.term_name} • ${s.academic_year_name}`],
                ['Payer Name', s.payer_name || '—'],
                ['Transaction Ref', s.transaction_reference || '—'],
                ['Fee Allocation', s.fee_allocation_label || 'General School Fees Account'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-1.5 last:border-0">
                  <span className="text-slate-500">{k}</span>
                  <span className="font-medium text-slate-900 text-right">{v}</span>
                </div>
              ))}
            </div>

            {/* Totals (strictly single currency) */}
            <div className="mx-6 mb-5 rounded-lg bg-blue-50 border border-blue-200 p-4 grid grid-cols-2 gap-4">
              <div>
                <div className="text-[10px] font-semibold uppercase text-blue-700">
                  Amount Received ({s.currency})
                </div>
                <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {formatCurrency(s.amount, s.currency)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-semibold uppercase text-blue-700">
                  Outstanding Balance ({s.currency})
                </div>
                <div
                  className={`text-xl font-bold tabular-nums mt-0.5 ${
                    s.balance_after_payment > 0 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {formatCurrency(s.balance_after_payment, s.currency)}
                </div>
              </div>
            </div>

            {s.exchange_rate_used && s.original_currency && s.original_currency !== s.currency && (
              <div className="px-6 pb-3 text-[11px] text-slate-600">
                Recorded conversion: {formatCurrency(s.original_amount ?? s.amount, s.original_currency)} at rate{' '}
                {s.exchange_rate_used}.
              </div>
            )}

            <div className="px-6 pb-5 pt-2 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100">
              <span>Authorized staff: <strong className="text-slate-800">{s.authorized_staff}</strong></span>
              <span>Stamp / Signature: __________________</span>
            </div>
          </div>
        </DialogBody>
        <DialogFooter className="no-print">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print Receipt
          </Button>
          <Button size="sm" onClick={() => generateReceiptPDF(school, receipt)}>
            <Download className="h-3.5 w-3.5" /> Download PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
