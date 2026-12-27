import { Link } from 'react-router'
import { COMMON_TEXT, INFO_LINKS, INFO_NAV_LABEL } from '../constants'
import { Logo } from './Logo'

export function SiteFooter() {
  return (
    <footer className="bg-brad-900 text-brad-100">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <nav aria-label={INFO_NAV_LABEL} className="mb-8">
          <ul className="flex flex-wrap gap-x-6">
            {INFO_LINKS.map(({ to, label }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="focus-visible:outline-crema-50 inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="bg-crema-50 paper chamfer self-start px-4 py-3 [--chamfer:10px]">
            <Logo withTagline />
          </div>
          <p className="max-w-md text-sm">{COMMON_TEXT.footerNote}</p>
        </div>
      </div>
    </footer>
  )
}
