import mongoose, { Schema, type InferSchemaType } from "mongoose";

import { ORDER_STATUS, PAYMENT_STATUS } from "../../constants/orderStatus.js";

const orderSchema = new Schema(
  {
    batchId: {
      type: Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
    },

    batchTitle: {
      type: String,
      required: true,
    },

    cropName: {
      type: String,
      required: true,
    },

    image: {
      type: String,
      required: true,
    },

    harvestDate: {
      type: Date,
      required: true,
    },

    operatorEmail: {
      type: String,
      required: true,
      lowercase: true,
    },

    farmName: {
      type: String,
      required: true,
    },

    buyerName: {
      type: String,
      required: true,
    },

    buyerEmail: {
      type: String,
      required: true,
      lowercase: true,
    },

    buyerPhone: {
      type: String,
      required: true,
    },

    deliveryAddress: {
      type: String,
      required: true,
    },

    deliveryDistrict: {
      type: String,
      required: true,
    },

    quantityKg: {
      type: Number,
      required: true,
      min: 1,
    },

    pricePerKg: {
      type: Number,
      required: true,
      min: 1,
    },

    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 1,
    },

    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PENDING,
    },

    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.UNPAID,
    },

    tranId: {
      type: String,
      required: true,
      unique: true,
    },

    stripeSessionId: {
      type: String,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  },
);

export type OrderDocument = InferSchemaType<typeof orderSchema>;

const Order =
  (mongoose.models.Order as mongoose.Model<OrderDocument> | undefined) ??
  mongoose.model<OrderDocument>("Order", orderSchema);

export default Order;
