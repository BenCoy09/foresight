import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Foresight", short_name: "Foresight", description: "Turn any headline into a prediction market.", start_url: "/markets", display: "standalone", background_color: "#08090b", theme_color: "#08090b", icons: [{ src: "/icon", sizes: "512x512", type: "image/png" }, { src: "/apple-icon", sizes: "180x180", type: "image/png" }] };
}
