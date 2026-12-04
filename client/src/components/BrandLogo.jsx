export function BrandLogo({ dark = false }) {
  return <img
    className="brand-logo"
    src={dark ? '/presyonatin-logo-white.svg' : '/presyonatin-logo.svg'}
    alt="PresyoNatin"
    width="525"
    height="100"
  />;
}
