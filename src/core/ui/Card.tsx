import type { HTMLAttributes, PropsWithChildren } from "react";
export function Card({ children, className = "", ...props }: PropsWithChildren<HTMLAttributes<HTMLDivElement>>) {
  return <section {...props} className={`lifeos-card ${className}`.trim()}>{children}</section>;
}
