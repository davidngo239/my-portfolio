// Lucide icons, vendored with their license in public/icons/.
const aliases = { arrow: 'arrow-up-right', file: 'file-text', code: 'code-xml', reset: 'rotate-ccw' };
export default function Icon({ name, size = 18, ...props }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}><use href={`/icons/lucide.svg#${aliases[name] || name}`}/></svg>;
}
