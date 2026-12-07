interface PageBackdropProps {
  src?: string;
  fixed?: boolean;
}

export default function PageBackdrop({
  src = "/neon-aurora-particle-mesh.png",
  fixed = true,
}: PageBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={`${fixed ? "fixed" : "absolute"} inset-0 z-0 overflow-hidden bg-[#07080d]`}
    >
      <img
        src={src}
        alt=""
        className="h-full w-full object-cover object-center opacity-80 brightness-110"
      />
      <div className="absolute inset-0 bg-[#07080d]/30" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07080d]/10 via-[#07080d]/20 to-[#07080d]/65" />
    </div>
  );
}
