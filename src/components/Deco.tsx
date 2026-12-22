export const asset = (name: string) => `assets/${name}.png`;

/** decorative cut-out from the decor sheet */
export function Deco({
  name,
  style,
  className = "",
  alt = "",
}: {
  name: string;
  style?: React.CSSProperties;
  className?: string;
  alt?: string;
}) {
  return (
    <img
      src={asset(name)}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      className={`deco ${className}`}
      style={style}
      draggable={false}
    />
  );
}

/** small inline cut-out used in normal flow (not absolute) */
export function Cut({
  name,
  style,
  className = "",
  alt = "",
}: {
  name: string;
  style?: React.CSSProperties;
  className?: string;
  alt?: string;
}) {
  return (
    <img
      src={asset(name)}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      className={className}
      style={style}
      draggable={false}
    />
  );
}
