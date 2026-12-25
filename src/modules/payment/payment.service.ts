import mongoose from "mongoose";
import Stripe from "stripe";

import Order from "../order/order.model.js";
import Batch from "../batch/batch.model.js";
import Payment from "./payment.model.js";

import getStripe from "../../config/stripe.js";
import { env } from "../../config/env.js";
import ApiError from "../../utils/ApiError.js";

const createCheckoutSession = async (orderId: string, buyerEmail: string) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, "Invalid order ID");
  }

  const order = await Order.findOne({
    _id: orderId,
    buyerEmail,
  });

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.status !== "pending" || order.paymentStatus !== "unpaid") {
    throw new ApiError(400, "This order is not available for payment");
  }

  const stripe = getStripe();

  // Existing Session check
  if (order.stripeSessionId) {
    const existingSession = await stripe.checkout.sessions.retrieve(
      order.stripeSessionId,
    );

    if (existingSession.status === "open" && existingSession.url) {
      return {
        sessionId: existingSession.id,
        checkoutUrl: existingSession.url,
      };
    }

    if (existingSession.status === "complete") {
      throw new ApiError(
        400,
        "This order has already been submitted for payment",
      );
    }
  }

  const amountInPoisha = Math.round(order.totalAmount * 100);

  if (!Number.isSafeInteger(amountInPoisha) || amountInPoisha <= 0) {
    throw new ApiError(400, "Invalid payment amount");
  }

  const checkoutSession = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      customer_email: order.buyerEmail,
      client_reference_id: order._id.toString(),

      line_items: [
        {
          price_data: {
            currency: "bdt",
            product_data: {
              name: order.batchTitle,
              description: `${order.cropName} - ${order.quantityKg} kg`,
            },
            unit_amount: amountInPoisha,
          },
          quantity: 1,
        },
      ],

      metadata: {
        orderId: order._id.toString(),
        tranId: order.tranId,
      },

      payment_intent_data: {
        metadata: {
          orderId: order._id.toString(),
          tranId: order.tranId,
        },
      },

      success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.CLIENT_URL}/payment/cancel?orderId=${order._id}`,
    },
    {
      idempotencyKey: `checkout-${order.tranId}`,
    },
  );

  if (!checkoutSession.url) {
    throw new ApiError(500, "Failed to create Stripe checkout session");
  }
  await Order.updateOne(
    {
      _id: order._id,
      buyerEmail,
      status: "pending",
      paymentStatus: "unpaid",
    },
    {
      $set: {
        stripeSessionId: checkoutSession.id,
      },
    },
  );
  return {
    sessionId: checkoutSession.id,
    checkoutUrl: checkoutSession.url,
  };
};

const handleStripeWebhook = async (rawBody: Buffer, signature: string) => {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new ApiError(503, "Stripe webhook secret is not configured");
  }

  const stripe = getStripe();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    throw new ApiError(400, "Invalid Stripe webhook signature");
  }

  const supportedEvents = [
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "checkout.session.async_payment_failed",
    "checkout.session.expired",
  ];

  if (!supportedEvents.includes(event.type)) {
    return { received: true, processed: false };
  }

  const checkoutSession = event.data.object as Stripe.Checkout.Session;

  // A completed event is not necessarily a paid event.
  if (
    (event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded") &&
    checkoutSession.payment_status !== "paid"
  ) {
    return { received: true, processed: false };
  }

  const orderId = checkoutSession.metadata?.orderId;
  const tranId = checkoutSession.metadata?.tranId;

  if (!orderId || !tranId) {
    throw new ApiError(400, "Invalid Stripe checkout metadata");
  }

  const dbSession = await mongoose.startSession();

  try {
    let result = {
      received: true,
      processed: false,
      refundPending: false,
    };

    await dbSession.withTransaction(async () => {
      const existingPayment = await Payment.findOne({
        stripeSessionId: checkoutSession.id,
      }).session(dbSession);

      if (existingPayment) {
        return;
      }

      const order = await Order.findOne({
        _id: orderId,
        tranId,
      }).session(dbSession);

      if (!order) {
        throw new ApiError(404, "Order not found");
      }

      // Verify the gateway amount and currency against the database order.
      if (
        checkoutSession.currency !== "bdt" ||
        checkoutSession.amount_total !== Math.round(order.totalAmount * 100) ||
        checkoutSession.client_reference_id !== order._id.toString()
      ) {
        throw new ApiError(
          400,
          "Stripe payment details do not match the order",
        );
      }

      const paymentIntentId =
        typeof checkoutSession.payment_intent === "string"
          ? checkoutSession.payment_intent
          : undefined;

      const isSuccessful =
        event.type === "checkout.session.completed" ||
        event.type === "checkout.session.async_payment_succeeded";

      const paymentStatus = isSuccessful
        ? "VALID"
        : event.type === "checkout.session.expired"
          ? "CANCELLED"
          : "FAILED";

      // Do not change an order that has already been processed.
      if (order.status !== "pending" || order.paymentStatus !== "unpaid") {
        return;
      }

      if (!isSuccessful) {
        await Order.updateOne(
          { _id: order._id },
          {
            $set: {
              status: "failed",
              paymentStatus: "unpaid",
            },
          },
          { session: dbSession },
        );

        await Payment.create(
          [
            {
              orderId: order._id,
              batchId: order.batchId,
              tranId: order.tranId,
              stripeSessionId: checkoutSession.id,
              ...(paymentIntentId && { paymentIntentId }),
              amount: order.totalAmount,
              currency: "BDT",
              status: paymentStatus,
              buyerEmail: order.buyerEmail,
              operatorEmail: order.operatorEmail,
              cropName: order.cropName,
            },
          ],
          { session: dbSession },
        );

        result = {
          received: true,
          processed: true,
          refundPending: false,
        };

        return;
      }

      // Deduct stock only after verified successful payment.
      const updatedBatch = await Batch.findOneAndUpdate(
        {
          _id: order.batchId,
          status: "open",
          availableKg: { $gte: order.quantityKg },
        },
        {
          $inc: {
            availableKg: -order.quantityKg,
          },
        },
        {
          new: true,
          session: dbSession,
        },
      );

      if (!updatedBatch) {
        // Payment is valid, but stock is no longer available.
        await Order.updateOne(
          { _id: order._id },
          {
            $set: {
              status: "cancelled",
              paymentStatus: "refund_pending",
            },
          },
          { session: dbSession },
        );

        await Payment.create(
          [
            {
              orderId: order._id,
              batchId: order.batchId,
              tranId: order.tranId,
              stripeSessionId: checkoutSession.id,
              ...(paymentIntentId && { paymentIntentId }),
              amount: order.totalAmount,
              currency: "BDT",
              status: "VALID",
              buyerEmail: order.buyerEmail,
              operatorEmail: order.operatorEmail,
              cropName: order.cropName,
            },
          ],
          { session: dbSession },
        );

        result = {
          received: true,
          processed: true,
          refundPending: true,
        };

        return;
      }

      await Order.updateOne(
        { _id: order._id },
        {
          $set: {
            status: "confirmed",
            paymentStatus: "paid",
          },
        },
        { session: dbSession },
      );

      await Payment.create(
        [
          {
            orderId: order._id,
            batchId: order.batchId,
            tranId: order.tranId,
            stripeSessionId: checkoutSession.id,
            ...(paymentIntentId && { paymentIntentId }),
            amount: order.totalAmount,
            currency: "BDT",
            status: "VALID",
            buyerEmail: order.buyerEmail,
            operatorEmail: order.operatorEmail,
            cropName: order.cropName,
          },
        ],
        { session: dbSession },
      );

      result = {
        received: true,
        processed: true,
        refundPending: false,
      };
    });

    return result;
  } catch (error) {
    // A duplicate webhook may race with another delivery.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return {
        received: true,
        processed: false,
        refundPending: false,
      };
    }

    throw error;
  } finally {
    await dbSession.endSession();
  }
};

const getMyPayments = async (buyerEmail: string) => {
  return Payment.find({ buyerEmail }).sort({ createdAt: -1 });
};

export const paymentService = {
  createCheckoutSession,
  handleStripeWebhook,
  getMyPayments,
};
