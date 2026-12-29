import type { ButtonHTMLAttributes, PropsWithChildren } from "react";
export function Button({ children, className = "", ...props }: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>) {
  return <button {...props} className={`lifeos-button ${className}`.trim()}>{children}</button>;
}
