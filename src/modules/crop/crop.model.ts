import mongoose, { Schema, type InferSchemaType } from "mongoose";

const cropSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Crop name is required"],
      unique: true,
      trim: true,
    },

    category: {
      type: String,
      required: [true, "Crop category is required"],
      enum: [
        "Fruit",
        "Vegetable",
        "Rice & Grain",
        "Fish",
        "Honey & Dairy",
        "Spice",
      ],
    },

    image: {
      type: String,
      required: [true, "Crop image is required"],
    },

    season: {
      type: String,
      required: [true, "Crop season is required"],
    },

    description: {
      type: String,
      required: [true, "Crop description is required"],
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

export type CropDocument = InferSchemaType<typeof cropSchema>;

const Crop =
  (mongoose.models.Crop as mongoose.Model<CropDocument> | undefined) ??
  mongoose.model<CropDocument>("Crop", cropSchema);

export default Crop;
