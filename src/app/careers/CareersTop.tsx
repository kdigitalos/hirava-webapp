import Image from "next/image";
import Link from "next/link";

/** Brand row of the public candidate pages (prototype apply.html .top): logo and the careers name. */
export function CareersTop({ link = true }: { link?: boolean }) {
  const brand = <><Image src="/brand/hirava-reference.png" alt="" width={46} height={28} /><strong style={{ fontSize: 15 }}>HIRAVA Careers</strong></>;
  return <div className="top">{link ? <Link href="/careers" style={{ display: "flex", alignItems: "center", gap: 12 }}>{brand}</Link> : brand}</div>;
}
