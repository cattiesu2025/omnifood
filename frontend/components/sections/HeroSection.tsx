import Image from 'next/image'
import Link from 'next/link'

const customerImages = [
  { src: '/img/customers/customer-1.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-2.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-3.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-4.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-5.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-6.jpg', alt: 'Customer photo' },
]

export default function HeroSection() {
  return (
    <section className="section-hero">
      <div className="hero">
        <div className="hero-text-box">
          <h1 className="heading-primary">
            A healthy meal delivered to your door, every single day
          </h1>
          <p className="hero-description">
            The smart 365-days-per-year food subscription that will make you
            eat healthy again. Tailored to your personal tastes and
            nutritional needs.
          </p>
          <Link href="/register" className="btn btn--full margin-right-sm">
            Start eating well
          </Link>
          <Link href="#how" className="btn btn--outline">
            Learn more &darr;
          </Link>
          <div className="delivered-meals">
            <div className="delivered-imgs">
              {customerImages.map((img, index) => (
                <Image
                  key={index}
                  src={img.src}
                  alt={img.alt}
                  width={48}
                  height={48}
                />
              ))}
            </div>
            <p className="delivered-text">
              <span>250,000+</span> meals delivered last year!
            </p>
          </div>
        </div>
        <div className="hero-img-box">
          <Image
            src="/img/hero.png"
            className="hero-img"
            alt="Woman enjoying food, meals in storage container, and food bowls on a table"
            width={600}
            height={600}
            priority
          />
        </div>
      </div>
    </section>
  )
}
