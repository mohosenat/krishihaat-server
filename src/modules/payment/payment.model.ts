import mongoose, { Schema, type InferSchemaType } from "mongoose";

const paymentSchema = new Schema(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    batchId: {
      type: Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
    },
    tranId: {
      type: String,
      required: true,
    },
    stripeSessionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    paymentIntentId: {
      type: String,
    },
    valId: {
      type: String,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      required: true,
      default: "BDT",
    },
    status: {
      type: String,
      enum: ["VALID", "FAILED", "CANCELLED"],
      required: true,
    },
    cardType: {
      type: String,
    },
    buyerEmail: {
      type: String,
      required: true,
      lowercase: true,
    },
    operatorEmail: {
      type: String,
      required: true,
      lowercase: true,
    },
    cropName: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  },
);

export type PaymentDocument = InferSchemaType<typeof paymentSchema>;

const Payment =
  (mongoose.models.Payment as mongoose.Model<PaymentDocument> | undefined) ??
  mongoose.model<PaymentDocument>("Payment", paymentSchema);

export default Payment;
