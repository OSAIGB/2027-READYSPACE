import { Check, CheckCircle2, Circle, Lock, ShieldCheck, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CLEARANCE_ITEMS } from '../data/subjectRules';
import {
  buildCheckoutReference,
  formatNaira,
  PRICING_TIERS,
  type PaymentProvider,
  type PricingTier,
} from '../services/payments';
import type { UserProfile } from '../types/readyspace';

interface ClearanceTiersProps {
  profile: UserProfile;
  clearanceChecked: Record<string, boolean>;
  onToggleClearance: (id: string) => void;
  onUpgradePreview: (tier: 'free' | 'pro') => void;
  onOpenAdmin: () => void;
}

type ClearanceTrack = 'UNIBEN' | 'JUPEB' | 'DIRECT_ENTRY';

export const ClearanceTiers: React.FC<ClearanceTiersProps> = ({
  profile,
  clearanceChecked,
  onToggleClearance,
  onUpgradePreview,
  onOpenAdmin,
}) => {
  const [track, setTrack] = useState<ClearanceTrack>('UNIBEN');
  const [checkoutTier, setCheckoutTier] = useState<PricingTier | null>(null);
  const [provider, setProvider] = useState<PaymentProvider>('paystack');

  const items = useMemo(() => CLEARANCE_ITEMS.filter((c) => c.track === track), [track]);
  const doneCount = items.filter((c) => clearanceChecked[c.id]).length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  const daysUntil = (iso: string) => {
    const diff = new Date(iso).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / 86400_000));
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Clearance & Plans
          </h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Track UNIBEN, JUPEB, and Direct Entry documents alongside transparent Naira pricing.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="rs-focus min-h-[42px] px-4 rounded-lg border border-[#E5E3DC] bg-white text-xs font-semibold text-[#111827] hover:border-[#4F46E5] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
        >
          <Lock className="h-3.5 w-3.5 text-[#4B5563]" />
          <span>Admin Console</span>
        </button>
      </div>

      {/* Clearance Checklist + Deadline Tracker */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#ECEAE3]" role="tablist">
            {(['UNIBEN', 'JUPEB', 'DIRECT_ENTRY'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={track === t}
                onClick={() => setTrack(t)}
                className={`rs-focus min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  track === t
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {t === 'DIRECT_ENTRY' ? 'Direct Entry' : t}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#4F46E5]">
            {doneCount}/{items.length} ready ({pct}%)
          </span>
        </div>

        <div className="rs-card overflow-hidden">
          <div className="h-1.5 w-full bg-[#ECEAE3]">
            <div
              className="h-full bg-[#4F46E5] transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="divide-y divide-[#E5E3DC]">
            {items.map((item) => {
              const checked = Boolean(clearanceChecked[item.id]);
              const dLeft = daysUntil(item.deadlineIso);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleClearance(item.id)}
                  className="rs-focus w-full px-5 py-4 flex items-start gap-3.5 text-left hover:bg-[#FAF9F6] transition-colors"
                >
                  {checked ? (
                    <CheckCircle2 className="h-5 w-5 text-[#047857] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-5 w-5 text-[#9CA3AF] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          checked ? 'text-[#4B5563] line-through' : 'text-[#111827]'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#B45309] shrink-0">
                        {checked ? 'Done' : `${dLeft}d left`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4B5563] leading-relaxed">
                      {item.detail}
                      {item.feeHint ? ` · ${item.feeHint}` : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Free vs Pro Pricing Tiers */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111827]">
            Free vs. Pro plans
          </h2>
          <span className="text-xs text-[#4B5563]">
            Ready for Paystack & Flutterwave webhooks
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {PRICING_TIERS.map((tier) => {
            const isCurrent =
              (tier.id === 'free' && profile.tier === 'free') ||
              (tier.id === 'pro_monthly' && profile.tier === 'pro');
            return (
              <div
                key={tier.id}
                className={`rs-card p-6 flex flex-col justify-between ${
                  tier.highlight ? 'border-[#4F46E5] bg-[#EEF2FF]/35' : ''
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[#111827]">
                      {tier.name}
                    </h3>
                    {tier.highlight && (
                      <span className="text-xs font-semibold text-[#4F46E5]">Popular</span>
                    )}
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold tabular-nums text-[#111827]">
                      {formatNaira(tier.priceNaira)}
                    </span>
                    <span className="text-xs text-[#4B5563]">{tier.cadence}</span>
                  </div>
                  <p className="mt-2 text-xs text-[#4B5563]">{tier.summary}</p>
                  <ul className="mt-4 pt-4 border-t border-[#E5E3DC] space-y-2.5 text-xs text-[#111827]">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-[#047857] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  {tier.id === 'free' ? (
                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => onUpgradePreview('free')}
                      className="rs-focus w-full min-h-[44px] rounded-lg border border-[#E5E3DC] bg-white text-xs font-semibold text-[#111827] disabled:opacity-60"
                    >
                      {isCurrent ? 'Current plan' : 'Switch to Free'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCheckoutTier(tier)}
                      className="rs-focus w-full min-h-[44px] rounded-lg bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA] transition-colors"
                    >
                      {isCurrent ? 'Manage Pro plan' : `Upgrade to ${tier.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Checkout Webhook Hook Modal */}
      {checkoutTier && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 border border-[#E5E3DC] shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-bold text-[#111827]">
                  Checkout hook: {checkoutTier.name}
                </h3>
                <p className="text-xs text-[#4B5563] mt-0.5 tabular-nums">
                  {formatNaira(checkoutTier.priceNaira)} · {checkoutTier.cadence}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutTier(null)}
                aria-label="Close checkout"
                className="rs-focus min-h-[36px] min-w-[36px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#FAF9F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['paystack', 'flutterwave'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProvider(p)}
                  className={`rs-focus min-h-[44px] rounded-lg border text-xs font-semibold capitalize transition-colors ${
                    provider === p
                      ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                      : 'bg-white text-[#111827] border-[#E5E3DC]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-[#FAF9F6] border border-[#E5E3DC] p-3.5 text-xs space-y-1.5 text-[#4B5563]">
              <p className="flex items-center gap-1.5 font-semibold text-[#111827]">
                <ShieldCheck className="h-4 w-4 text-[#047857]" />
                <span>Webhook reference preview</span>
              </p>
              <p className="font-mono text-[#4F46E5] break-all">
                {buildCheckoutReference(provider, checkoutTier.id)}
              </p>
              <p className="leading-relaxed">
                Live payments are currently disconnected. Connect your server-side{' '}
                <span className="font-mono">/api/payments/initialize</span> and {provider} webhook signature verifier inside{' '}
                <span className="font-mono">src/services/payments.ts</span>.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCheckoutTier(null)}
                className="rs-focus flex-1 min-h-[44px] rounded-lg border border-[#E5E3DC] text-xs font-medium text-[#111827]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpgradePreview('pro');
                  setCheckoutTier(null);
                }}
                className="rs-focus flex-1 min-h-[44px] rounded-lg bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA]"
              >
                Preview Pro locally
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
