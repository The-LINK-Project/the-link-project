/**
 * Words with a strip of LINK's mint tape behind them: the hero's wordmark, and
 * the headings that echo it. The strip covers the letters' full height and has
 * torn ends. Its heading needs `isolate`, so the strip stays above the page's
 * background.
 */
const Tape = ({ children }: { children: React.ReactNode }) => (
    <span className="relative inline-block whitespace-nowrap">
        <span
            aria-hidden
            className="absolute -inset-x-[0.1em] top-1/2 -z-10 h-[0.88em] -translate-y-1/2 -rotate-[2.5deg] bg-primary [clip-path:polygon(0_4%,1.2%_0,99%_0,100%_5%,99.2%_30%,100%_52%,99.1%_76%,100%_96%,98.8%_100%,1%_100%,0_94%,0.8%_70%,0_48%,0.9%_24%)]"
        />
        {children}
    </span>
);

export default Tape;
