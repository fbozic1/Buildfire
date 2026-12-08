import type { CSSProperties, ReactNode } from "react";
import styles from "./GuideFigure.module.css";
import shotsJson from "./shots.json";
import { parseManifest, PHONE_MEDIA, type Manifest, type ShotId } from "./manifest";

export const MANIFEST: Manifest = parseManifest(shotsJson);

const globbed = import.meta.glob<string>("./shots/*.webp", { eager: true, query: "?url", import: "default" });

/** Image URL by file name, e.g. "gnosis-desktop.webp". */
export const SHOT_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(globbed).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1), url]),
);

type FigureViewProps = {
  id: ShotId;
  entry: Manifest[ShotId];
  urls: Record<string, string>;
  alt: string;
  legend: readonly ReactNode[];
};

export function FigureView({ id, entry, urls, alt, legend }: FigureViewProps) {
  const { desktop, phone } = entry;
  // Unitless natural widths: the CSS scales the numbers by (shown width / natural width).
  const frameStyle = { "--w": desktop.width, "--pw": phone.width } as CSSProperties;
  return (
    <figure className={styles.figure} data-shot={id}>
      <div className={styles.frame} style={frameStyle}>
        <picture className={styles.picture}>
          <source media={PHONE_MEDIA} srcSet={urls[phone.file]} width={phone.width} height={phone.height} />
          <img
            className={styles.image}
            src={urls[desktop.file]}
            width={desktop.width}
            height={desktop.height}
            alt={alt}
            loading="lazy"
            decoding="async"
          />
        </picture>
        {desktop.markers.map((d, i) => {
          const p = phone.markers[i] ?? d;
          const style = { "--dx": `${d.x}%`, "--dy": `${d.y}%`, "--px": `${p.x}%`, "--py": `${p.y}%` } as CSSProperties;
          return (
            <span key={d.n} className={styles.marker} data-marker aria-hidden="true" style={style}>
              {d.n}
            </span>
          );
        })}
      </div>
      {/* The role keeps the list in Safari and VoiceOver, which drop it for a list with list-style none. */}
      <ol className={styles.legend} role="list">
        {legend.map((item, i) => (
          <li key={i} className={styles.item}>
            <span className={styles.badge} aria-hidden="true">
              {i + 1}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function GuideFigure({ id, alt, legend }: { id: ShotId; alt: string; legend: readonly ReactNode[] }) {
  return <FigureView id={id} entry={MANIFEST[id]} urls={SHOT_URLS} alt={alt} legend={legend} />;
}
