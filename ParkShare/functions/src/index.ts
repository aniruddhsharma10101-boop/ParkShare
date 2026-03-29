// functions/src/index.ts
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import Stripe from 'stripe';
import Razorpay from 'razorpay';
import * as crypto from 'crypto';

admin.initializeApp();
const db = admin.firestore();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-04-10' });

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

// ─── Helper: Send push notification ────────────────────────────────────────
async function sendPushNotification(userId: string, title: string, body: string, data?: any) {
  const userDoc = await db.collection('users').doc(userId).get();
  const pushToken = userDoc.data()?.pushToken;
  if (!pushToken) return;

  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: pushToken, title, body, data, sound: 'default' }),
  });
}

// ─── STRIPE: Create Payment Intent ─────────────────────────────────────────
export const createPaymentIntent = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  const { amount, currency, bookingId } = data;

  const userDoc = await db.collection('users').doc(context.auth.uid).get();
  let customerId = userDoc.data()?.stripeCustomerId;

  if (!customerId) {
    const customer = await stripe.customers.create({ email: userDoc.data()?.email });
    customerId = customer.id;
    await db.collection('users').doc(context.auth.uid).update({ stripeCustomerId: customerId });
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency,
    customer: customerId,
    metadata: { bookingId, userId: context.auth.uid },
    capture_method: 'manual', // Hold, capture after booking confirmed
  });

  await db.collection('bookings').doc(bookingId).update({
    paymentIntentId: paymentIntent.id,
    paymentStatus: 'authorized',
  });

  return { clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id };
});

// ─── RAZORPAY: Create Order ─────────────────────────────────────────────────
export const createRazorpayOrder = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  const { amount, currency, bookingId } = data;

  const order = await razorpay.orders.create({
    amount,
    currency,
    notes: { bookingId, userId: context.auth.uid },
  });

  await db.collection('bookings').doc(bookingId).update({
    razorpayOrderId: order.id,
    paymentStatus: 'pending',
  });

  return {
    orderId: order.id,
    keyId: process.env.RAZORPAY_KEY_ID,
    amount: order.amount,
    currency: order.currency,
  };
});

// ─── RAZORPAY: Verify Payment Signature ─────────────────────────────────────
export const verifyRazorpayPayment = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = data;

  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expected !== razorpay_signature) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid payment signature');
  }

  const bookingRef = db.collection('bookings').doc(bookingId);
  const booking = (await bookingRef.get()).data();

  await bookingRef.update({
    razorpayPaymentId: razorpay_payment_id,
    status: 'confirmed',
    paymentStatus: 'captured',
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Notify host
  await sendPushNotification(
    booking!.hostId,
    '🎉 New Booking!',
    `You have a new booking for your space.`,
    { type: 'new_booking', bookingId },
  );

  return { success: true };
});

// ─── Confirm Booking (host action) ─────────────────────────────────────────
export const confirmBooking = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  const { bookingId } = data;

  const bookingRef = db.collection('bookings').doc(bookingId);
  const booking = (await bookingRef.get()).data();

  if (booking?.hostId !== context.auth.uid) {
    throw new functions.https.HttpsError('permission-denied', 'Not your booking to confirm');
  }

  await bookingRef.update({
    status: 'confirmed',
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Capture Stripe payment if applicable
  if (booking?.paymentIntentId) {
    await stripe.paymentIntents.capture(booking.paymentIntentId);
  }

  await sendPushNotification(
    booking!.renterId,
    '✅ Booking Confirmed!',
    'Your parking booking has been confirmed.',
    { type: 'booking_confirmed', bookingId },
  );

  return { success: true };
});

// ─── Cancel Booking ─────────────────────────────────────────────────────────
export const cancelBooking = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  const { bookingId, reason } = data;

  const bookingRef = db.collection('bookings').doc(bookingId);
  const booking = (await bookingRef.get()).data();

  const isParticipant = booking?.renterId === context.auth.uid || booking?.hostId === context.auth.uid;
  if (!isParticipant) throw new functions.https.HttpsError('permission-denied', 'Not your booking');

  // Refund via Stripe
  if (booking?.paymentIntentId) {
    const pi = await stripe.paymentIntents.retrieve(booking.paymentIntentId);
    if (pi.status === 'requires_capture') {
      await stripe.paymentIntents.cancel(booking.paymentIntentId);
    } else if (['succeeded', 'amount_capturable_updated'].includes(pi.status)) {
      await stripe.refunds.create({ payment_intent: booking.paymentIntentId });
    }
  }

  await bookingRef.update({
    status: 'cancelled',
    cancellationReason: reason,
    paymentStatus: 'refunded',
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  const notifyId = context.auth.uid === booking!.renterId ? booking!.hostId : booking!.renterId;
  await sendPushNotification(notifyId, '❌ Booking Cancelled', `A booking has been cancelled: ${reason}`);

  return { success: true };
});

// ─── Process Host Payout ────────────────────────────────────────────────────
export const processHostPayout = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  const { bookingId } = data;

  const booking = (await db.collection('bookings').doc(bookingId).get()).data();
  const host = (await db.collection('users').doc(booking!.hostId).get()).data();

  if (!host?.stripeAccountId) {
    throw new functions.https.HttpsError('failed-precondition', 'Host Stripe account not connected');
  }

  const platformFee = Math.round(booking!.totalAmount * 0.1 * 100); // 10% platform fee
  const hostAmount = Math.round(booking!.totalAmount * 100) - platformFee;

  const transfer = await stripe.transfers.create({
    amount: hostAmount,
    currency: booking!.currency.toLowerCase(),
    destination: host.stripeAccountId,
    metadata: { bookingId },
  });

  await db.collection('transactions').add({
    bookingId, userId: booking!.hostId, type: 'payout',
    amount: hostAmount / 100, currency: booking!.currency,
    stripeId: transfer.id, status: 'completed',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  await sendPushNotification(booking!.hostId, '💰 Payout Sent!', `₹${hostAmount / 100} has been sent to your account.`);
  return { success: true };
});

// ─── Get Stripe Connect Onboarding URL ─────────────────────────────────────
export const getStripeConnectOnboardingUrl = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');

  let accountId: string;
  const userDoc = await db.collection('users').doc(context.auth.uid).get();

  if (userDoc.data()?.stripeAccountId) {
    accountId = userDoc.data()!.stripeAccountId;
  } else {
    const account = await stripe.accounts.create({ type: 'express', country: 'IN' });
    accountId = account.id;
    await db.collection('users').doc(context.auth.uid).update({ stripeAccountId: accountId });
  }

  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: 'https://parkshare.app/reauth',
    return_url: 'https://parkshare.app/connected',
    type: 'account_onboarding',
  });

  return { url: accountLink.url };
});

// ─── Scheduled: Complete expired bookings ─────────────────────────────────
export const completeExpiredBookings = functions.pubsub.schedule('every 30 minutes').onRun(async () => {
  const now = admin.firestore.Timestamp.now();
  const snapshot = await db.collection('bookings')
    .where('status', '==', 'confirmed')
    .where('endTime', '<=', now)
    .get();

  const batch = db.batch();
  for (const doc of snapshot.docs) {
    batch.update(doc.ref, { status: 'completed', updatedAt: now });
  }
  await batch.commit();
  console.log(`Completed ${snapshot.size} bookings`);
});

// ─── Stripe Webhook ─────────────────────────────────────────────────────────
export const stripeWebhook = functions.https.onRequest(async (req, res) => {
  const sig = req.headers['stripe-signature'] as string;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    res.status(400).send(`Webhook Error: ${err}`);
    return;
  }

  switch (event.type) {
    case 'payment_intent.payment_failed': {
      const pi = event.data.object as Stripe.PaymentIntent;
      const bookingId = pi.metadata.bookingId;
      if (bookingId) {
        await db.collection('bookings').doc(bookingId).update({ paymentStatus: 'failed', status: 'cancelled' });
      }
      break;
    }
  }

  res.json({ received: true });
});
