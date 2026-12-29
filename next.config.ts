import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The report page reads the dataset at run time, so it must be deployed with it.
  outputFileTracingIncludes: { "/report": ["./data/dataset.xlsx"] },
};

export default nextConfig;
