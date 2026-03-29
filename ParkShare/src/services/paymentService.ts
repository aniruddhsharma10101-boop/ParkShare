// src/services/paymentService.ts
import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

export const paymentService = {
  // --- Stripe: Create Payment Intent ---
  async createStripePaymentIntent(params: {
    amount: number;      // in smallest currency unit (paise/cents)
    currency: string;
    bookingId: string;
    customerId?: string;
  }): Promise<{ clientSecret: string; paymentIntentId: string }> {
    const createIntent = httpsCallable(functions, 'createPaymentIntent');
    const result = await createIntent(params);
    return result.data as { clientSecret: string; paymentIntentId: string };
  },

  // --- Razorpay: Create Order ---
  async createRazorpayOrder(params: {
    amount: number;       // in paise (INR smallest unit)
    currency: string;
    bookingId: string;
    notes?: Record<string, string>;
  }): Promise<{
    orderId: string;
    keyId: string;
    amount: number;
    currency: string;
  }> {
    const createOrder = httpsCallable(functions, 'createRazorpayOrder');
    const result = await createOrder(params);
    return result.data as any;
  },

  // --- Verify Razorpay Payment ---
  async verifyRazorpayPayment(params: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    bookingId: string;
  }): Promise<{ success: boolean }> {
    const verify = httpsCallable(functions, 'verifyRazorpayPayment');
    const result = await verify(params);
    return result.data as { success: boolean };
  },

  // --- Get Stripe Connect Onboarding URL (for hosts) ---
  async getStripeConnectOnboardingUrl(userId: string): Promise<{ url: string }> {
    const getUrl = httpsCallable(functions, 'getStripeConnectOnboardingUrl');
    const result = await getUrl({ userId });
    return result.data as { url: string };
  },

  // --- Process payout to host ---
  async processHostPayout(bookingId: string): Promise<void> {
    const payout = httpsCallable(functions, 'processHostPayout');
    await payout({ bookingId });
  },

  // --- Get transaction history ---
  async getTransactionHistory(userId: string): Promise<any[]> {
    const getTxns = httpsCallable(functions, 'getTransactionHistory');
    const result = await getTxns({ userId });
    return result.data as any[];
  },

  // --- Refund payment ---
  async refundPayment(bookingId: string, reason: string): Promise<void> {
    const refund = httpsCallable(functions, 'refundPayment');
    await refund({ bookingId, reason });
  },

  formatAmount(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
    }).format(amount);
  },
};
