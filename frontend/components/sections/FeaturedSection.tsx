import Image from 'next/image'

const logos = [
  { src: '/img/logos/techcrunch.png', alt: 'Techcrunch logo' },
  { src: '/img/logos/business-insider.png', alt: 'Business Insider logo' },
  { src: '/img/logos/the-new-york-times.png', alt: 'The New York Times logo' },
  { src: '/img/logos/forbes.png', alt: 'Forbes logo' },
  { src: '/img/logos/usa-today.png', alt: 'USA Today logo' },
]

export default function FeaturedSection() {
  return (
    <section className="section-featured">
      <div className="container">
        <h2 className="heading-featured-in">As featured in</h2>
        <div className="logos">
          {logos.map((logo, index) => (
            <Image
              key={index}
              src={logo.src}
              alt={logo.alt}
              width={150}
              height={32}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
