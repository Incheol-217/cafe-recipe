import { brandName } from "../lib/brand";
const [first, ...rest] = brandName.split(" ");
export function Wordmark() {
  return (
    <span className="wordmark">
      {first} <span>{rest.join(" ")}</span>
    </span>
  );
}
