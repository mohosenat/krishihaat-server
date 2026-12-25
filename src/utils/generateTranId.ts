import { randomBytes } from "node:crypto";

const generateTranId = (): string => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = randomBytes(6).toString("hex").toUpperCase();

  return `KH-${timestamp}-${random}`;
};

export default generateTranId;
