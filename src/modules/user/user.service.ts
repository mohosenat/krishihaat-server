import { ObjectId } from "mongodb";
import { authDb } from "../../config/db.js";
import ApiError from "../../utils/ApiError.js";

interface UserProfile {
  _id: ObjectId;
  name: string;
  email: string;
  image?: string;
  role: "user" | "operator" | "admin";
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
  isVerified: boolean;
  createdAt: Date;
}

interface UpdateProfileData {
  name?: string;
  image?: string;
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
}

const userCollection = authDb.collection<UserProfile>("users");

// Convert string user ID to MongoDB ObjectId
const getObjectId = (userId: string): ObjectId => {
  if (!ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user ID");
  }

  return new ObjectId(userId);
};

// Get logged-in user's profile
const getMyProfile = async (userId: string) => {
  const user = await userCollection.findOne(
    { _id: getObjectId(userId) },
    {
      projection: {
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        phone: 1,
        district: 1,
        address: 1,
        farmName: 1,
        isVerified: 1,
        createdAt: 1,
      },
    },
  );

  if (!user) {
    throw new ApiError(404, "User profile not found");
  }

  return user;
};

// Update logged-in user's profile
const updateMyProfile = async (userId: string, payload: UpdateProfileData) => {
  const allowedFields: (keyof UpdateProfileData)[] = [
    "name",
    "image",
    "phone",
    "district",
    "address",
    "farmName",
  ];

  const updateData: UpdateProfileData = {};

  for (const field of allowedFields) {
    const value = payload[field];

    if (value !== undefined) {
      Object.assign(updateData, { [field]: value });
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(400, "No valid profile fields provided");
  }

  const result = await userCollection.updateOne(
    { _id: getObjectId(userId) },
    {
      $set: {
        ...updateData,
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    throw new ApiError(404, "User profile not found");
  }

  return getMyProfile(userId);
};

// Request operator access
const requestOperator = async (userId: string, farmName: string) => {
  const normalizedFarmName = farmName.trim();

  if (!normalizedFarmName) {
    throw new ApiError(400, "Farm name is required for operator accounts");
  }

  const objectId = getObjectId(userId);

  const currentUser = await userCollection.findOne({
    _id: objectId,
  });

  if (!currentUser) {
    throw new ApiError(404, "User profile not found");
  }

  if (currentUser.role === "admin") {
    throw new ApiError(403, "Admin accounts cannot request operator access");
  }

  await userCollection.updateOne(
    { _id: objectId },
    {
      $set: {
        role: "operator",
        farmName: normalizedFarmName,
        isVerified: false,
        updatedAt: new Date(),
      },
    },
  );

  return getMyProfile(userId);
};

// Set operator verification status
const setOperatorVerification = async (userId: string, isVerified: boolean) => {
  const result = await userCollection.updateOne(
    {
      _id: getObjectId(userId),
      role: "operator",
    },
    {
      $set: {
        isVerified,
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    throw new ApiError(404, "Operator account not found");
  }

  return getMyProfile(userId);
};

export const userService = {
  getMyProfile,
  updateMyProfile,
  requestOperator,
  setOperatorVerification,
};
