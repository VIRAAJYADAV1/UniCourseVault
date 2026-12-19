import Image from "next/image";

export function BrandLogo({
  size = "md",
  showSubtext = true,
  inverted = false,
}: {
  size?: "sm" | "md" | "lg";
  showSubtext?: boolean;
  inverted?: boolean;
}) {
  const boxClass =
    size === "lg"
      ? "h-12 w-12 rounded-2xl"
      : size === "sm"
        ? "h-9 w-9 rounded-xl"
        : "h-10 w-10 rounded-xl";

  const px = size === "lg" ? 48 : size === "sm" ? 36 : 40;

  return (
    <span className="inline-flex items-center gap-3 group">
      <span
        className={`uv-logo-badge relative flex shrink-0 items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-[1.04] ${boxClass}`}
      >
        <Image
          src="/images/unicoursevault-logo-v2.jpg"
          alt="UniCourseVault Logo"
          width={px}
          height={px}
          priority={size !== "sm"}
          className="uv-logo-img h-full w-full scale-[1.42] object-cover"
        />
      </span>
      <span className="leading-none">
        <span
          className={`flex items-baseline gap-0.5 font-extrabold tracking-[-0.025em] ${
            size === "lg" ? "text-xl" : size === "sm" ? "text-base" : "text-[1.15rem]"
          }`}
        >
          <span className={inverted ? "text-white" : "text-[#0A1B33] dark:text-white"}>
            UniCourse
          </span>
          <span className="bg-gradient-to-r from-[#1D63D8] via-[#2563EB] to-[#D4AF37] bg-clip-text text-transparent dark:from-[#60A5FA] dark:to-[#F0D57A]">
            Vault
          </span>
        </span>
        {showSubtext && (
          <span
            className={`mt-1 hidden text-[9.5px] font-semibold uppercase tracking-[0.16em] sm:block ${
              inverted ? "text-[#E7C866]/90" : "text-slate-500 dark:text-[#E7C866]/85"
            }`}
          >
            India Resource Network
          </span>
        )}
      </span>
    </span>
  );
}
