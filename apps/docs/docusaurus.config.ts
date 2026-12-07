import type { Config } from "@docusaurus/types";
import { siteTitle, siteDescription, siteOrigin, baseUrl } from "./site";

export default {
  title: siteTitle,
  tagline: siteDescription,
  url: siteOrigin,
  baseUrl,
  organizationName: "qbit-hub",
  projectName: "prismode-ui",
  trailingSlash: true,
  onBrokenLinks: "throw",
  favicon: "prismode.svg",
  presets: [
    [
      "classic",
      {
        blog: false,
        docs: {
          routeBasePath: "/",
          sidebarPath: false,
          breadcrumbs: false,
          showLastUpdateTime: false,
        },
        theme: { customCss: ["./src/style.css", "./src/docs.css"] },
      },
    ],
  ],
  plugins: ["./prismode-plugin.ts"],
  themeConfig: {
    metadata: [{ name: "description", content: siteDescription }],
    colorMode: { disableSwitch: true },
    prism: { additionalLanguages: ["bash"] },
  },
} satisfies Config;
