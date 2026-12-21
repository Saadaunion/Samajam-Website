import { BrandMark } from "./BrandMark";

const LINKS = ["Feature", "Services", "About Us", "Blog"];

export function SiteFooter() {
  return (
    <footer className="bg-paper" id="get-started">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-6">
        <div className="border-t border-[#ecece8] py-10">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="flex items-center gap-2.5">
              <BrandMark className="h-7 w-7 text-ink" />
              <span className="text-[14px] font-semibold tracking-[-0.03em] text-ink">
                Golt
              </span>
            </div>

            <nav className="flex flex-wrap items-center gap-x-7 gap-y-2" aria-label="Footer">
              {LINKS.map((label) => (
                <a
                  key={label}
                  href={`#${label.toLowerCase().replace(" ", "-")}`}
                  className="text-[11.5px] font-medium tracking-[-0.005em] text-[#7b7b74] transition-colors duration-200 hover:text-[#1b1b19]"
                >
                  {label}
                </a>
              ))}
            </nav>

            <p className="text-[10.5px] tracking-[-0.005em] text-[#a2a29b]">
              © 2026 Golt. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
