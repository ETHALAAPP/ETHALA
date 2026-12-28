// Keep the namespaces distinct. A record can't turn a health document into
// a public portrait or a conversation attachment.
export const isPhotoRef = (value: unknown): boolean => typeof value === "string" && /^media:photo-[a-z0-9-]{6,90}$/.test(value);
export const isHealthRef = (value: unknown): boolean => typeof value === "string" && /^media:health-[a-z0-9-]{6,90}$/.test(value);
