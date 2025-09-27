import type { SVGProps } from "react";

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width="1em"
      height="1em"
      {...props}
    >
      <path
        fill="currentColor"
        d="M128 24a104 104 0 1 0 104 104A104.11 104.11 0 0 0 128 24Zm-8 168a56 56 0 0 1-28.32-105.33l69.75 40.27A55.93 55.93 0 0 1 120 192Zm39.12-25.26-69.75-40.27a56 56 0 0 1 49.06-49.06l69.75 40.27a56 56 0 0 1-49.06 49.06Z"
      />
    </svg>
  );
}
