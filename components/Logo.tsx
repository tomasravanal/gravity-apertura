// Marca GRAVITY: anillo con los 7 colores de grado + palabra en negrita
const C = ["#8BCB4C", "#EDE837", "#375B9A", "#DD4236", "#8645A6", "#231F20", "#D84BAE"];

export function Anillo({ size = 22 }: { size?: number }) {
  const r = 9, L = 2 * Math.PI * r, seg = L / C.length;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden style={{ flex: "none", transform: "rotate(-90deg)" }}>
      {C.map((c, i) => (
        <circle key={c} cx="12" cy="12" r={r} fill="none" stroke={c} strokeWidth="4.2" strokeDasharray={`${seg - 1.2} ${L - seg + 1.2}`} strokeDashoffset={-i * seg} />
      ))}
    </svg>
  );
}

export function Logo({ size = 22, sub }: { size?: number; sub?: string }) {
  return (
    <span className="logo" style={{ fontSize: size }}>
      <Anillo size={size * 1.15} />
      <span>
        <b>GRAVITY</b>
        {sub && <small>{sub}</small>}
      </span>
    </span>
  );
}
