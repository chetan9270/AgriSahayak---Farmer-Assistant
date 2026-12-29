/**
 * Normalizes Indian mobile numbers to E.164 format (+91XXXXXXXXXX).
 * Accepts: "9876543210", "+919876543210", "919876543210", or numbers with spaces/hyphens.
 */
const normalizeIndianMobile = (rawInput) => {
  if (typeof rawInput !== "string") return null;

  const cleaned = rawInput.replace(/[\s\-()]/g, "");

  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }

  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  if (/^\+91[6-9]\d{9}$/.test(cleaned)) {
    return cleaned;
  }

  return null;
};

const maskMobile = (mobile) => {
  if (!mobile || mobile.length < 4) return "****";
  return `${mobile.slice(0, 3)}******${mobile.slice(-4)}`;
};

module.exports = { normalizeIndianMobile, maskMobile };
