import mongoose, { Schema, type InferSchemaType } from "mongoose";

import { BATCH_STATUS } from "../../constants/batchStatus.js";

const batchSchema = new Schema(
  {
    cropId: {
      type: Schema.Types.ObjectId,
      ref: "Crop",
      required: true,
    },

    cropName: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Fruit",
        "Vegetable",
        "Rice & Grain",
        "Fish",
        "Honey & Dairy",
        "Spice",
      ],
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    image: {
      type: String,
      required: true,
    },

    district: {
      type: String,
      required: true,
    },

    harvestDate: {
      type: Date,
      required: true,
    },

    totalKg: {
      type: Number,
      required: true,
      min: 1,
    },

    availableKg: {
      type: Number,
      required: true,
      min: 0,
    },

    pricePerKg: {
      type: Number,
      required: true,
      min: 1,
    },

    minOrderKg: {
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

    status: {
      type: String,
      enum: Object.values(BATCH_STATUS),
      default: BATCH_STATUS.OPEN,
    },

    operatorName: {
      type: String,
      required: true,
    },

    operatorEmail: {
      type: String,
      required: true,
    },

    farmName: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

export type BatchDocument = InferSchemaType<typeof batchSchema>;

const Batch =
  (mongoose.models.Batch as mongoose.Model<BatchDocument> | undefined) ??
  mongoose.model<BatchDocument>("Batch", batchSchema);

export default Batch;
