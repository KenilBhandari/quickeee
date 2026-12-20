/**
 * Single place for store identity + every business threshold in the spec.
 * Change the owner name here and the footer updates everywhere.
 */
export const OWNER_NAME = "Kenil Bhandari";
export const STORE_NAME = "Orbital Salvage Co.";

export const FREE_DELIVERY_THRESHOLD = 999; // strictly greater than this ships free
export const DELIVERY_FEE = 49;
export const COD_LIMIT = 5000; // COD only when amountPayable < 5000
export const MAX_QTY = 10;
export const MIN_QTY = 1;
export const STORAGE_KEY = "quickeee:v1";

export const FOOTER_TEXT = `Made with ❤️ by ${OWNER_NAME}`;
