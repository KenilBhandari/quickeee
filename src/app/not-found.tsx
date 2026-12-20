import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <p className="mono-label">SIGNAL LOST · 404</p>
      <h1>This orbit doesn&apos;t exist.</h1>
      <p>The page you&apos;re looking for drifted out of range.</p>
      <Link href="/">Back to the salvage bay</Link>
    </div>
  );
}
