import Link from 'next/link'

export default function Navigation() {
  return (
    <nav className="main-nav">
      <ul className="main-nav-list">
        <li>
          <Link className="main-nav-link" href="#how">
            How it works
          </Link>
        </li>
        <li>
          <Link className="main-nav-link" href="#meals">
            Meals
          </Link>
        </li>
        <li>
          <Link className="main-nav-link" href="#testimonials">
            Testimonials
          </Link>
        </li>
        <li>
          <Link className="main-nav-link" href="#pricing">
            Pricing
          </Link>
        </li>
        <li>
          <Link className="main-nav-link nav-cta" href="/register">
            Try for free
          </Link>
        </li>
      </ul>
    </nav>
  )
}
