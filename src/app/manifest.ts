import type { MetadataRoute } from "next";

/** Lets employees install Hirava on a phone or desktop home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hirava — HRMS & RMS",
    short_name: "Hirava",
    description: "Attendance, leave, claims, recruitment and HR in one place.",
    start_url: "/systems",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#4f46e5",
    icons: [
      { src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
