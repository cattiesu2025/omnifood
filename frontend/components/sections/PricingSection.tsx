import Link from 'next/link'

const plans = [
  {
    name: 'Starter',
    price: 399,
    pricePerMeal: 13,
    className: 'pricing-plan--starter',
    features: [
      { text: '1 meal per day', included: true },
      { text: 'Order from 11am to 9pm', included: true },
      { text: 'Delivery is free', included: true },
      { text: '', included: false },
    ],
  },
  {
    name: 'Complete',
    price: 649,
    pricePerMeal: 11,
    className: 'pricing-plan--complete',
    features: [
      { text: '2 meals per day', included: true, bold: true },
      { text: 'Order 24/7', included: true, bold: true },
      { text: 'Delivery is free', included: true },
      { text: 'Get access to latest recipes', included: true },
    ],
  },
]

const features = [
  {
    icon: 'infinite',
    title: 'Never cook again!',
    text: 'Our subscriptions cover 365 days per year, even including major holidays.',
  },
  {
    icon: 'nutrition',
    title: 'Local and organic',
    text: 'Our cooks only use local, fresh, and organic products to prepare your meals.',
  },
  {
    icon: 'leaf',
    title: 'No waste',
    text: 'All our partners only use reusable containers to package all your meals.',
  },
  {
    icon: 'pause',
    title: 'Pause anytime',
    text: 'Going on vacation? Just pause your subscription, and we refund unused days.',
  },
]

export default function PricingSection() {
  return (
    <section className="section-pricing" id="pricing">
      <div className="container">
        <span className="subheading">Pricing</span>
        <h2 className="heading-secondary">
          Eating well without breaking the bank
        </h2>
      </div>

      <div className="container grid grid--2-cols margin-bootom-md">
        {plans.map((plan) => (
          <div key={plan.name} className={`pricing-plan ${plan.className}`}>
            <header className="plan-header">
              <p className="plan-name">{plan.name}</p>
              <p className="plan-price">
                <span>$</span>{plan.price}
              </p>
              <p className="plan-text">
                per month. That&apos;s just ${plan.pricePerMeal} per meal!
              </p>
            </header>
            <ul className="list">
              {plan.features.map((feature, index) => (
                <li key={index} className="list-item">
                  {feature.included ? (
                    <>
                      <svg className="list-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="30" height="30">
                        <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M416 128L192 384l-96-96"/>
                      </svg>
                      <span>
                        {feature.bold ? <strong>{feature.text}</strong> : feature.text}
                      </span>
                    </>
                  ) : (
                    <svg className="list-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="30" height="30">
                      <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M368 368L144 144M368 144L144 368"/>
                    </svg>
                  )}
                </li>
              ))}
            </ul>
            <div className="plan-sign-up">
              <Link href="/register" className="btn btn--full margin-right-sm">
                Start eating well
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="container grid">
        <aside className="plan-details">
          Prices include all applicable taxes. You can cancel at any time.
          Both plans include the following:
        </aside>
      </div>

      <div className="container grid grid--4-cols">
        {features.map((feature) => (
          <div key={feature.title} className="feature">
            <FeatureIcon name={feature.icon} />
            <p className="feature-title">{feature.title}</p>
            <p className="feature-text">{feature.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function FeatureIcon({ name }: { name: string }) {
  const icons: Record<string, JSX.Element> = {
    infinite: (
      <svg className="feature-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
        <path d="M256 256s-48-96-126-96c-54.12 0-98 43-98 96s43.88 96 98 96c37.51 0 71-22.41 94-48M256 256s48 96 126 96c54.12 0 98-43 98-96s-43.88-96-98-96c-37.51 0-71 22.41-94 48" fill="none" stroke="currentColor" strokeLinecap="round" strokeMiterlimit="10" strokeWidth="32"/>
      </svg>
    ),
    nutrition: (
      <svg className="feature-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
        <path d="M352 128c-32.26-2.89-64 16-96 16s-63.75-19-96-16c-64 6-96 64-96 160 0 80 64 192 111.2 192s51.94-24 80.8-24 33.59 24 80.8 24S448 368 448 288c0-96-29-154-96-160z" fill="none" stroke="currentColor" strokeMiterlimit="10" strokeWidth="32"/>
      </svg>
    ),
    leaf: (
      <svg className="feature-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
        <path d="M321.89 171.42C233 114 141 155.22 56 65.22c-19.8-21-8.3 235.5 98.1 332.7 77.79 71 197.9 63.08 238.4-5.92s18.28-163.17-70.61-220.58zM173 253c86 81 175 129 292 147" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32"/>
      </svg>
    ),
    pause: (
      <svg className="feature-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
        <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M176 96h16v320h-16zM320 96h16v320h-16z"/>
      </svg>
    ),
  }
  return icons[name] || null
}
