import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  poweredByHeader: false,
  // The AWS container image sets NEXT_OUTPUT=standalone; local `next start` is unchanged.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  /**
   * HRMS was built as a standalone app mounted at "/", so ~247 of its internal
   * links and redirects still point at "/Admin/...", "/Employee/...",
   * "/dashboard" and "/payroll". Rather than rewrite those across 73 files,
   * forward the legacy paths to their new home under "/HRMS".
   */
  async redirects() {
    return [
      { source: "/Admin/:path*", destination: "/HRMS/Admin/:path*", permanent: false },
      { source: "/Employee/:path*", destination: "/HRMS/Employee/:path*", permanent: false },
      { source: "/admin/:path*", destination: "/HRMS/admin/:path*", permanent: false },
      { source: "/employee/:path*", destination: "/HRMS/employee/:path*", permanent: false },
      { source: "/dashboard", destination: "/HRMS/dashboard", permanent: false },
      { source: "/payroll", destination: "/HRMS/payroll", permanent: false },

      /**
       * RMS was likewise built at "/", so its links point at "/job-openings",
       * "/candidates" and so on. These prefixes are RMS-only, so they forward
       * cleanly. The one exception is "/dashboard", which both products claim â€”
       * HRMS keeps it above, and RMS's nav config points at "/RMS/dashboard".
       */
      { source: "/job-openings/:path*", destination: "/RMS/job-openings/:path*", permanent: false },
      { source: "/candidates/:path*", destination: "/RMS/candidates/:path*", permanent: false },
      { source: "/candidate/:path*", destination: "/RMS/candidate/:path*", permanent: false },
      { source: "/interviews/:path*", destination: "/RMS/interviews/:path*", permanent: false },
      { source: "/feedback/:path*", destination: "/RMS/feedback/:path*", permanent: false },
      { source: "/analytics", destination: "/RMS/analytics", permanent: false },
    ];
  },
};

export default nextConfig;
