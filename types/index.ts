import { SVGProps } from "react";

export type IconSvgProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

export * from "./auth";
export * from "./analytics";
export * from "./affiliate";
export * from "./student";
export * from "./question";
export * from "./paymentPlan";
export * from "./payment";
