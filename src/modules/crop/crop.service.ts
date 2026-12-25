import Crop from "./crop.model.js";
import Batch from "../batch/batch.model.js";
import ApiError from "../../utils/ApiError.js";

interface CreateCropPayload {
  name: string;
  category:
    | "Fruit"
    | "Vegetable"
    | "Rice & Grain"
    | "Fish"
    | "Honey & Dairy"
    | "Spice";
  image: string;
  season: string;
  description: string;
}

type UpdateCropPayload = Partial<CreateCropPayload>;

const createCrop = async (payload: CreateCropPayload) => {
  const existingCrop = await Crop.findOne({
    name: payload.name,
  });

  if (existingCrop) {
    throw new ApiError(409, "Crop already exists");
  }

  return Crop.create(payload);
};

const getAllCrops = async () => {
  return Crop.find().sort({ createdAt: -1 });
};

const getActiveCrops = async () => {
  return Crop.find({ isActive: true }).sort({ name: 1 });
};

const updateCrop = async (cropId: string, payload: UpdateCropPayload) => {
  const crop = await Crop.findByIdAndUpdate(cropId, payload, {
    new: true,
    runValidators: true,
  });

  if (!crop) {
    throw new ApiError(404, "Crop not found");
  }

  return crop;
};

const deleteCrop = async (cropId: string) => {
  const crop = await Crop.findById(cropId);

  if (!crop) {
    throw new ApiError(404, "Crop not found");
  }

  const batchUsingCrop = await Batch.exists({ cropId: crop._id });
  if (batchUsingCrop) {
    throw new ApiError(
      409,
      "This crop is used by existing batches and cannot be deleted. Deactivate it instead.",
    );
  }

  await Crop.deleteOne({ _id: crop._id });
  return null;
};

export const cropService = {
  createCrop,
  getAllCrops,
  getActiveCrops,
  updateCrop,
  deleteCrop,
};
