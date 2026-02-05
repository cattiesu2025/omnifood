import Image from 'next/image'
import Link from 'next/link'
import Navigation from './Navigation'

export default function Header() {
  return (
    <header className="header">
      <Link href="/">
        <Image
          className="logo"
          alt="Omnifood logo"
          src="/img/omnifood-logo.png"
          width={146}
          height={24}
        />
      </Link>
      <Navigation />
      <button className="btn-mobile-nav" aria-label="Toggle navigation">
        <svg className="icon-mobile-nav" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
          <path fill="none" stroke="currentColor" strokeLinecap="round" strokeMiterlimit="10" strokeWidth="48" d="M88 152h336M88 256h336M88 360h336"/>
        </svg>
        <svg className="icon-mobile-nav" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
          <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M368 368L144 144M368 144L144 368"/>
        </svg>
      </button>
    </header>
  )
}
