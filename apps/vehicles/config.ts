import type { AppConfig } from "@app/shared/types";
export const config: AppConfig = {
  site: "vehicles",
  name: "Gaadi Bazar",
  accent: "#F26B21",
  bg: "#14171C",
  text: "#F2F4F7",
  placeholder: "Brand or model",
  fields: [
    {
      key: "type",
      label: "Type",
      type: "select",
      options: ["Bike", "Car"],
    },
    {
      key: "brand_model",
      label: "Brand and model",
      type: "text",
    },
    {
      key: "year_bs",
      label: "Year (BS)",
      type: "number",
    },
    {
      key: "km_driven",
      label: "Km driven",
      type: "number",
    },
    {
      key: "engine_cc",
      label: "Engine (cc)",
      type: "number",
    },
    {
      key: "owners",
      label: "Number of owners",
      type: "number",
    },
    {
      key: "transmission",
      label: "Transmission",
      type: "select",
      options: ["Manual", "Automatic"],
    },
  ],
};
