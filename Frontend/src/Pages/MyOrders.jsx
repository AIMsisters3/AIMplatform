import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Clock, Truck, Link2, Upload, Loader2, Eye, CheckCircle2, XCircle, FileText, AlertCircle, MapPin } from 'lucide-react';
import api from '../api/axios.js';
import FulfillmentChoice from '../Components/FulfillmentChoice.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const DOCUMENT_LINKS = [
  { type: 'confirmation', key: 'mo_doc_confirmation' },
  { type: 'invoice', key: 'mo_doc_invoice' },
  { type: 'payment_instructions', key: 'mo_doc_payment_instructions' },
  { type: 'receipt', key: 'mo_doc_receipt' },
  { type: 'deposit_receipt', key: 'mo_doc_deposit_receipt' },
  { type: 'balance_statement', key: 'mo_doc_balance_statement' },
  { type: 'packing_slip', key: 'mo_doc_packing_slip' },
  { type: 'delivery_note', key: 'mo_doc_delivery_note' },
  { type: 'pickup_confirmation', key: 'mo_doc_pickup_confirmation' },
  { type: 'credit_note', key: 'mo_doc_credit_note' },
];

const STATUS_BADGE = {
  awaiting_approval: 'bg-amber-100 text-amber-700',
  awaiting_payment: 'bg-amber-100 text-amber-700',
  processing: 'bg-sky-100 text-sky-700',
  supplier_ordered: 'bg-sky-100 text-sky-700',
  arrived: 'bg-violet-100 text-violet-700',
  ready_for_pickup: 'bg-violet-100 text-violet-700',
  shipped: 'bg-secondary/10 text-secondary',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-600',
};

const PAYMENT_BADGE = {
  pending: 'bg-ink/10 text-ink/50',
  awaiting_verification: 'bg-amber-100 text-amber-700',
  partially_paid: 'bg-sky-100 text-sky-700',
  paid: 'bg-emerald-100 text-emerald-700',
  failed: 'bg-red-100 text-red-600',
  expired: 'bg-red-100 text-red-600',
  cancelled: 'bg-ink/10 text-ink/50',
  refunded: 'bg-ink/10 text-ink/50',
  partially_refunded: 'bg-ink/10 text-ink/50',
};

const RECORD_BADGE = {
  awaiting_verification: { labelKey: 'mo_record_awaiting_verification', className: 'bg-amber-100 text-amber-700', icon: Clock },
  verified: { labelKey: 'mo_record_verified', className: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
  rejected: { labelKey: 'mo_record_rejected', className: 'bg-red-100 text-red-600', icon: XCircle },
};

const KIND_LABEL_KEY = { pay_later: 'mo_kind_pay_later', on_order: 'mo_kind_on_order', standard: null };
const CLOSED_PAYMENT_STATES = ['paid', 'cancelled', 'expired', 'refunded'];

// Order/payment/procurement status values are backend enums (see Order
// model + migration 016/046) - translate the ones we know, but never
// show a raw translation key for one we don't: fall back to the plain
// Title Case rendering this always used before, not the key itself.
function label(s) {
  return (s || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
function statusLabel(s, t, prefix) {
  const key = `${prefix}${s}`;
  const val = t(key);
  return val === key ? label(s) : val;
}

function PaymentHistory({ orderId, refreshKey }) {
  const { t } = useLanguage();
  const [records, setRecords] = useState(null);

  useEffect(() => {
    api.get(`/orders/${orderId}/payments`).then((r) => setRecords(r.data?.data?.items || [])).catch(() => setRecords([]));
  }, [orderId, refreshKey]);

  async function viewProof(paymentId) {
    try {
      const res = await api.get(`/payments/${paymentId}/proof`, { responseType: 'blob' });
      window.open(URL.createObjectURL(res.data), '_blank');
    } catch {
      // best-effort
    }
  }

  if (!records || records.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold text-ink/40">{t('mo_payment_submissions')}</p>
      {records.map((r) => {
        const meta = RECORD_BADGE[r.status] || {};
        const Icon = meta.icon || Clock;
        return (
          <div key={r.id} className="flex items-center justify-between gap-3 bg-surface/60 rounded-xl2 px-3 py-2">
            <span className="text-ink/70">
              N$ {Number(r.amount).toFixed(2)} · {r.method === 'manual_mobile_wallet' ? t('mo_mobile_wallet') : t('mo_bank_transfer')}
              {r.reference && ` · ${t('mo_ref')}: ${r.reference}`}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {r.proof_file_path && (
                <button onClick={() => viewProof(r.id)} className="text-secondary" aria-label={t('mo_view_proof')}><Eye className="w-3.5 h-3.5" /></button>
              )}
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${meta.className || 'bg-ink/10 text-ink/50'}`}>
                <Icon className="w-2.5 h-2.5" /> {meta.labelKey ? t(meta.labelKey) : label(r.status)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PaymentSubmitForm({ orderId, defaultAmount, onSubmitted }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState('manual_bank');
  const [amount, setAmount] = useState(defaultAmount.toFixed(2));
  const [reference, setReference] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!reference.trim() && !file) {
      setError(t('mo_proof_required'));
      return;
    }
    setSubmitting(true);
    try {
      const data = new FormData();
      data.append('method', method);
      data.append('amount', amount);
      if (reference.trim()) data.append('reference', reference.trim());
      if (file) data.append('proof', file);
      await api.post(`/orders/${orderId}/payments`, data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setOpen(false);
      setReference('');
      setFile(null);
      onSubmitted();
    } catch (err) {
      setError(err.response?.data?.message || t('mo_submit_payment_error'));
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl2 bg-brand-gradient text-white text-sm font-bold shadow-glass hover:opacity-90 transition"
      >
        <Upload className="w-4 h-4" /> {t('mo_submit_payment_proof')}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-surface/60 rounded-xl2 p-4 space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="px-3 py-2 rounded-xl2 border border-ink/10 text-sm">
          <option value="manual_bank">{t('mo_bank_transfer')}</option>
          <option value="manual_mobile_wallet">{t('mo_mobile_wallet')}</option>
        </select>
        <input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)}
          placeholder={t('mo_amount_paid_placeholder')} className="px-3 py-2 rounded-xl2 border border-ink/10 text-sm" />
      </div>
      <input value={reference} onChange={(e) => setReference(e.target.value)}
        placeholder={t('mo_reference_placeholder')} className="w-full px-3 py-2 rounded-xl2 border border-ink/10 text-sm" />
      <input type="file" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files[0] || null)} className="text-xs" />
      {error && <p className="text-xs text-red-500">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl2 bg-brand-gradient text-white text-xs font-semibold shadow-glass disabled:opacity-60 flex items-center gap-1.5">
          {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {t('generic_submit')}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl2 text-xs font-semibold text-ink/50">{t('generic_cancel')}</button>
      </div>
    </form>
  );
}

export default function MyOrders() {
  const { t } = useLanguage();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [details, setDetails] = useState({}); // order id -> full order (with items)
  const [paymentsRefresh, setPaymentsRefresh] = useState({});

  useEffect(() => {
    api.get('/orders')
      .then((r) => {
        const items = r.data.data.items;
        setOrders(items);
        // Open straight to whichever order needs the customer's
        // attention — proof of payment, or a delivery/pickup choice —
        // instead of making them discover and click to find it.
        const needsAction = items.find((o) => needsPaymentProof(o) || needsFulfillmentChoice(o));
        if (needsAction) {
          setExpanded(needsAction.id);
          api.get(`/orders/${needsAction.id}`)
            .then((r2) => setDetails((d) => ({ ...d, [needsAction.id]: r2.data.data.item })))
            .catch(() => {});
        }
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  function needsPaymentProof(o) {
    const balanceDue = Number(o.grand_total) - Number(o.amount_paid || 0);
    return o.status !== 'awaiting_approval' && !CLOSED_PAYMENT_STATES.includes(o.payment_state) && balanceDue > 0;
  }

  function needsFulfillmentChoice(o) {
    return o.status === 'arrived' && !o.fulfillment_type;
  }

  function toggleExpand(orderId) {
    if (expanded === orderId) {
      setExpanded(null);
      return;
    }
    setExpanded(orderId);
    if (!details[orderId]) {
      api.get(`/orders/${orderId}`)
        .then((r) => setDetails((d) => ({ ...d, [orderId]: r.data.data.item })))
        .catch(() => {});
    }
  }

  function handleFulfillmentChosen(orderId, updatedOrder) {
    setDetails((d) => ({ ...d, [orderId]: updatedOrder }));
    setOrders((list) => list.map((o) => (o.id === orderId ? { ...o, ...updatedOrder } : o)));
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-14">
      <h1 className="text-3xl font-bold mb-8">{t('mo_title')}</h1>

      {loading ? (
        <p className="text-ink/50">{t('mo_loading')}</p>
      ) : orders.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <Package className="w-12 h-12 mx-auto text-ink/20 mb-3" />
          <p className="text-ink/50">{t('mo_empty')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const d = details[o.id];
            const balanceDue = Number(o.grand_total) - Number(o.amount_paid || 0);
            const canSubmitPayment = needsPaymentProof(o);
            const needsFulfillment = needsFulfillmentChoice(o);
            return (
              <div key={o.id} className="glass-card p-5">
                {(canSubmitPayment || needsFulfillment) && (
                  <div className="flex items-center gap-1.5 mb-3 px-3 py-1.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold w-fit">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {needsFulfillment ? t('mo_action_choose_fulfillment') : t('mo_action_submit_proof')}
                  </div>
                )}
                <button
                  onClick={() => toggleExpand(o.id)}
                  className="w-full flex flex-wrap items-center justify-between gap-3 text-left"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-semibold">{o.order_number}</p>
                      {KIND_LABEL_KEY[o.order_kind] && (
                        <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[10px] font-bold flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" /> {t(KIND_LABEL_KEY[o.order_kind])}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink/50">{new Date(o.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${STATUS_BADGE[o.status] || 'bg-ink/10'}`}>{statusLabel(o.status, t, 'mo_status_')}</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${PAYMENT_BADGE[o.payment_state] || 'bg-ink/10'}`}>{statusLabel(o.payment_state, t, 'mo_paystate_')}</span>
                    <span className="font-bold">N$ {Number(o.grand_total).toFixed(2)}</span>
                  </div>
                </button>

                {needsFulfillment && (
                  <div className="mt-4">
                    <FulfillmentChoice order={o} onDone={(updated) => handleFulfillmentChosen(o.id, updated)} />
                  </div>
                )}

                {expanded === o.id && (
                  <div className="mt-4 pt-4 border-t border-ink/10 space-y-3 text-sm">
                    {d ? (
                      <>
                        {d.items.map((li) => (
                          <div key={li.id} className="flex justify-between text-ink/70">
                            <span>
                              {li.product_name} × {li.quantity}
                              {li.variant_attributes_snapshot && (
                                <span className="text-ink/40"> ({Object.values(li.variant_attributes_snapshot).join(', ')})</span>
                              )}
                              {li.sourcing_type_snapshot === 'on_order' && li.procurement_status && (
                                <span className="ml-2 text-[10px] font-bold text-sky-600 uppercase">{statusLabel(li.procurement_status, t, 'mo_proc_')}</span>
                              )}
                            </span>
                            <span>N$ {(li.unit_price * li.quantity).toFixed(2)}</span>
                          </div>
                        ))}

                        {o.order_kind === 'pay_later' && d.pay_later && (
                          <div className="bg-surface/60 rounded-xl2 px-4 py-3">
                            {d.pay_later.approved_at ? (
                              <p className="text-ink/70">{t('mo_payment_due_by')} <span className="font-semibold">{new Date(d.pay_later.due_at).toLocaleString()}</span></p>
                            ) : d.pay_later.declined_at ? (
                              <p className="text-red-600">{t('mo_request_declined')}{d.pay_later.decline_reason ? `: ${d.pay_later.decline_reason}` : '.'}</p>
                            ) : (
                              <p className="text-ink/70">{t('mo_pay_later_awaiting')}</p>
                            )}
                          </div>
                        )}

                        {o.order_kind === 'on_order' && (
                          <div className="bg-surface/60 rounded-xl2 px-4 py-3 space-y-1">
                            {o.deposit_amount ? (
                              <>
                                <p className="text-ink/70">{t('mo_deposit')} ({o.deposit_percent}%): <span className="font-semibold">N$ {Number(o.deposit_amount).toFixed(2)}</span></p>
                                {o.deposit_deadline_at && <p className="text-ink/70">{t('mo_due_by')} <span className="font-semibold">{new Date(o.deposit_deadline_at).toLocaleString()}</span></p>}
                              </>
                            ) : (
                              <p className="text-ink/70">{t('mo_finalizing_deposit')}</p>
                            )}
                          </div>
                        )}

                        {balanceDue > 0 && (
                          <p className="text-ink/70">{t('mo_balance_due')}: <span className="font-semibold">N$ {balanceDue.toFixed(2)}</span></p>
                        )}

                        <PaymentHistory orderId={o.id} refreshKey={paymentsRefresh[o.id] || 0} />

                        {canSubmitPayment && (
                          <PaymentSubmitForm
                            orderId={o.id}
                            defaultAmount={o.deposit_amount && !o.deposit_paid_at ? Number(o.deposit_amount) : balanceDue}
                            onSubmitted={() => setPaymentsRefresh((p) => ({ ...p, [o.id]: (p[o.id] || 0) + 1 }))}
                          />
                        )}

                        {d.sibling_orders?.length > 0 && (
                          <p className="flex items-center gap-1.5 text-ink/50 text-xs">
                            <Link2 className="w-3.5 h-3.5" /> {t('mo_split_checkout')}: {d.sibling_orders.map((s) => s.order_number).join(', ')}
                          </p>
                        )}

                        {o.tracking_number && (
                          <p className="text-ink/60">{t('mo_tracking_number')}: <span className="font-semibold">{o.tracking_number}</span></p>
                        )}
                        {o.fulfillment_type ? (
                          <p className="text-ink/50 flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5" /> {o.fulfillment_type === 'pickup' ? t('mo_pickup') : t('mo_delivery')}
                            {o.delivery_area_name_snapshot ? ` — ${o.delivery_area_name_snapshot}` : ''}
                            {o.delivery_manual_address ? ` — ${o.delivery_manual_address}` : ''}
                            {o.delivery_fee_quote_source === 'pending_manual' && (
                              <span className="flex items-center gap-1 text-amber-600 font-semibold"><MapPin className="w-3 h-3" /> {t('mo_fee_tbc')}</span>
                            )}
                          </p>
                        ) : !needsFulfillment ? (
                          <p className="text-ink/40 flex items-center gap-1.5 text-xs">
                            <Truck className="w-3.5 h-3.5" /> {t('mo_fulfillment_pending')}
                          </p>
                        ) : null}

                        <div className="pt-2 border-t border-ink/10">
                          <p className="text-xs font-semibold text-ink/40 mb-1.5 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5" /> {t('mo_documents')}
                          </p>
                          <div className="flex flex-wrap gap-x-3 gap-y-1">
                            {DOCUMENT_LINKS.filter(({ type }) => {
                              if (type === 'payment_instructions' && o.payment_state === 'paid') return false;
                              if (type === 'receipt' && !['paid', 'partially_paid', 'partially_refunded', 'refunded'].includes(o.payment_state)) return false;
                              if (type === 'deposit_receipt' && !o.deposit_paid_at) return false;
                              if (type === 'balance_statement' && balanceDue <= 0.005) return false;
                              if ((type === 'packing_slip' || type === 'delivery_note') && o.fulfillment_type !== 'delivery') return false;
                              if (type === 'pickup_confirmation' && o.fulfillment_type !== 'pickup') return false;
                              if (type === 'credit_note' && !['refunded', 'partially_refunded'].includes(o.payment_state)) return false;
                              return true;
                            }).map(({ type, key }) => (
                              <Link
                                key={type}
                                to={`/orders/${o.id}/document?type=${type}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-secondary hover:underline"
                              >
                                {t(key)}
                              </Link>
                            ))}
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="text-ink/40">{t('mo_loading_items')}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
