/** The product name shown inside the dashboard. A separate build can set VITE_BRAND to white-label it (the documentation screenshots use "IBMS"). */
export const BRAND: string = (import.meta.env["VITE_BRAND"] as string | undefined) || "Webbora";
