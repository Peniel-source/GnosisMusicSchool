/** Sample-data previews of the portal: on in development, off on the live site. */
export const previewOn = process.env.NODE_ENV !== "production" || process.env.PORTAL_PREVIEW === "1";
