import Stripe from "stripe";
import { env } from "./env.js";
import ApiError from "../utils/ApiError.js";

const getStripe = (): Stripe => {
  if (!env.STRIPE_SECRET_KEY) {
    throw new ApiError(503, "Stripe API key is not configured");
  }

  return new Stripe(env.STRIPE_SECRET_KEY);
};

export default getStripe;
