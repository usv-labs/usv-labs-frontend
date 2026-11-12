/**
 * @type {import("prettier").Config &
 *   import("prettier-plugin-tailwindcss").PluginOptions}
 */
const config = {
  plugins: ["prettier-plugin-tailwindcss"],
  // Tailwind v4: the plugin reads the theme from the main stylesheet
  tailwindStylesheet: "./src/app/globals.css",
  // also sort classes inside cva(...) and cn(...) calls
  tailwindFunctions: ["cva", "cn"],
};

export default config;
