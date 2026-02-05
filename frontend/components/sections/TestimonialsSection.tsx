import Image from 'next/image'

const testimonials = [
  {
    name: 'Dave Bryson',
    image: '/img/customers/dave.jpg',
    text: 'Inexpensive, healthy and great-tasting meals, without even having to order manually! It feels truly magical.',
  },
  {
    name: 'Ben Hadley',
    image: '/img/customers/ben.jpg',
    text: "The AI algorithm is crazy good, it chooses the right meals for me every time. It's amazing not to worry about food anymore!",
  },
  {
    name: 'Steve Miller',
    image: '/img/customers/steve.jpg',
    text: "Omnifood is a life saver! I just started a company, so there's no time for cooking. I couldn't live without my daily meals now!",
  },
  {
    name: 'Hannah Smith',
    image: '/img/customers/hannah.jpg',
    text: 'I got Omnifood for the whole family, and it frees up so much time! Plus, everything is organic and vegan and without plastic.',
  },
]

const galleryImages = Array.from({ length: 12 }, (_, i) => ({
  src: `/img/gallery/gallery-${i + 1}.jpg`,
  alt: 'Photo of beautifully arranged food',
}))

export default function TestimonialsSection() {
  return (
    <section className="section-testimonials" id="testimonials">
      <div className="testimonials-container">
        <span className="subheading">Testimonials</span>
        <h2 className="heading-secondary">Once you try it, you can&apos;t go back</h2>
        <div className="testimonials">
          {testimonials.map((testimonial) => (
            <figure key={testimonial.name} className="testimonial">
              <Image
                className="testimonial-img"
                src={testimonial.image}
                alt={`Photo of customer ${testimonial.name}`}
                width={64}
                height={64}
              />
              <blockquote className="testimonial-text">
                {testimonial.text}
              </blockquote>
              <p className="testimonial-name">&mdash; {testimonial.name}</p>
            </figure>
          ))}
        </div>
      </div>

      <div className="gallery">
        {galleryImages.map((img, index) => (
          <figure key={index} className="gallery-item">
            <Image src={img.src} alt={img.alt} width={300} height={300} />
          </figure>
        ))}
      </div>
    </section>
  )
}
