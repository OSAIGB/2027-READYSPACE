/**
 * ReadySpace Billing & Webhook Adapter (Paystack / Flutterwave)
 * ---------------------------------------------------------------------------
 * Ready to wire to your Node/Express or Firebase Cloud Functions backend.
 * NEVER place secret keys (`PAYSTACK_SECRET_KEY`, `FLW_SECRET_KEY`) in client
 * code — only call `/api/payments/*` routes that verify webhook signatures
 * (`x-paystack-signature` or `verif-hash`) and flip `users/{uid}.tier = 'pro'`.
 */

export type PaymentProvider = 'paystack' | 'flutterwave';

export interface PricingTier {
  id: 'free' | 'pro_monthly' | 'pro_season';
  name: string;
  priceNaira: number;
  cadence: string;
  highlight?: boolean;
  summary: string;
  features: string[];
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'free',
    name: 'Free Starter',
    priceNaira: 0,
    cadence: 'forever',
    summary: 'Core daily trap-first drills and subject checker.',
    features: [
      'Daily 5-minute Trap-First Drill',
      'Subject-combination mismatch checker',
      '10 active Mistake Notebook slots',
      'Offline formula & cheat sheets',
      'Weekly Challenge & leaderboard access',
    ],
  },
  {
    id: 'pro_monthly',
    name: 'ReadySpace Pro',
    priceNaira: 1500,
    cadence: 'per month',
    highlight: true,
    summary: 'Full CBT simulator, unlimited remediation, and mocks.',
    features: [
      'Unlimited full-length timed CBT mocks',
      'Unlimited Mistake Notebook & 2-pass mastery',
      'Saturday Live Mock room + detailed ranking',
      'Weekly Parent Progress WhatsApp report',
      'UNIBEN / JUPEB / DE clearance deadline alerts',
    ],
  },
  {
    id: 'pro_season',
    name: 'Exam Season Pass',
    priceNaira: 4000,
    cadence: '6 months',
    summary: 'Best value across JAMB UTME through Post-UTME screening.',
    features: [
      'Everything in ReadySpace Pro',
      'Post-UTME school-specific packs (UNIBEN, UI, UNILAG)',
      'Offline bank download for low-data study',
      'Priority WhatsApp Help Desk support',
    ],
  },
];

export interface CheckoutPayload {
  provider: PaymentProvider;
  tierId: PricingTier['id'];
  email: string;
  amountNaira: number;
  reference: string;
}

/**
 * Generates a unique client reference before calling your server endpoint
 * (e.g. `POST /api/payments/initialize`).
 */
export function buildCheckoutReference(provider: PaymentProvider, tierId: string): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const prefix = provider === 'paystack' ? 'RSPK' : 'RSFL';
  return `${prefix}-${tierId.toUpperCase()}-${stamp}`;
}

export function formatNaira(amount: number): string {
  if (amount === 0) return '₦0';
  return `₦${amount.toLocaleString('en-NG')}`;
}
