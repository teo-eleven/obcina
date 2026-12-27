import { Link } from 'react-router'
import type { InfoSection } from '../../types'

const LINK =
  'text-brad-700 hover:text-afina-700 inline-flex min-h-11 items-center font-semibold underline'

/** One headed part of an information page. */
export function InfoSectionView({ section }: { readonly section: InfoSection }) {
  const { heading, paragraphs, list, link } = section
  return (
    <section className="mt-8 space-y-3">
      <h2 className="text-xl font-semibold">{heading}</h2>
      {paragraphs.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {list && (
        <ul className="list-disc space-y-1 pl-5">
          {list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {link &&
        (link.href.startsWith('/') ? (
          <Link to={link.href} className={LINK}>
            {link.label}
          </Link>
        ) : (
          <a href={link.href} rel="noopener noreferrer" className={LINK}>
            {link.label}
          </a>
        ))}
    </section>
  )
}
