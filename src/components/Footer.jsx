export function Footer() {
  return (
    /* 1. bg-transparent: Kita buat background utama footer bening agar tidak memotong layar.
      2. pt-24: Beri padding atas yang agak luas sebagai ruang transisi gradien blur.
    */
    <footer className="w-full bg-transparent text-neutral-400 py-8 px-6 relative z-30 mt-20">
      {/* =========================================================
         LAISAN GRADASI BLUR (Ini yang bikin menyatu/fade in)
         ========================================================= */}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-t from-neutral-950 via-neutral-950/80 to-transparent backdrop-blur-[6px]"
        style={{
          // Trik CSS Masking untuk membuat efek blurnya tipis di atas dan tebal di bawah
          WebkitMaskImage: "linear-gradient(to top, black 60%, transparent)",
          maskImage: "linear-gradient(to top, black 60%, transparent)",
        }}
      />

      {/* Konten Footer (Tetap sama, selalu center) */}
      <div className="max-w-6xl mx-auto flex flex-col items-center gap-6 text-center">
        {/* Sisi Atas: Branding */}
        <div>
          <h3 className="text-white font-bold text-lg tracking-tight font-serif drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
            Lord I'm Cat Five Hundred Miles
          </h3>
        </div>

        {/* Sisi Tengah: Instagram DM */}
        <div className="text-sm">
          <p className="text-xs text-neutral-500 uppercase tracking-wider font-semibold">
            Business Inquiries
          </p>
          <a
            href="https://www.instagram.com/webdotcum"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-300 hover:text-amber-400 transition-colors mt-0.5 block font-medium underline underline-offset-4 decoration-neutral-700 hover:decoration-amber-400"
          >
            Dm Me
          </a>
        </div>

        {/* Sisi Bawah: Hak Cipta */}
        <div className="text-xs text-neutral-500">
          <p>
            &copy; {new Date().getFullYear()} webdotcum. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
