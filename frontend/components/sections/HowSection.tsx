import Image from 'next/image'

const steps = [
  {
    number: '01',
    title: 'Tell us what you like (and what not)',
    description:
      "Never again waste time thinking about what to eat! Omnifood AI will create a 100% personalized weekly meal plan just for you. It makes sure you get all the nutrients and vitamins you need, no matter what diet you follow!",
    image: '/img/app/app-screen-1.png',
    imageAlt: 'iPhone app preference selection screen',
  },
  {
    number: '02',
    title: 'Approve your weekly meal plan',
    description:
      'Once per week, approve the meal plan generated for you by Omnifood AI. You can change ingredients, swap entire meals, or even add your own recipes.',
    image: '/img/app/app-screen-2.png',
    imageAlt: 'iPhone app meal approving plan screen',
  },
  {
    number: '03',
    title: 'Receive meals at convenient time',
    description:
      'Best chefs in town will cook your selected meal every day, and we will deliver it to your door whenever works best for you. You can change delivery schedule and address daily!',
    image: '/img/app/app-screen-3.png',
    imageAlt: 'iPhone app delivery screen',
  },
]

export default function HowSection() {
  return (
    <section className="section-how" id="how">
      <div className="container">
        <span className="subheading">How it works</span>
        <h2 className="heading-secondary">
          Your daily dose of health in 3 simple steps
        </h2>
      </div>
      <div className="container grid grid--2-cols grid--center-v">
        {steps.map((step, index) => (
          index % 2 === 0 ? (
            <div key={step.number}>
              <div className="step-text-box">
                <p className="step-number">{step.number}</p>
                <h3 className="heading-tertiary">{step.title}</h3>
                <p className="step-description">{step.description}</p>
              </div>
            </div>
          ) : null
        ))}
        {steps.map((step, index) => (
          index % 2 === 0 ? (
            <div className="step-img-box" key={`img-${step.number}`}>
              <Image
                src={step.image}
                className="step-img"
                alt={step.imageAlt}
                width={200}
                height={400}
              />
            </div>
          ) : null
        ))}
      </div>
      <div className="container grid grid--2-cols grid--center-v">
        <div className="step-img-box">
          <Image
            src={steps[1].image}
            className="step-img"
            alt={steps[1].imageAlt}
            width={200}
            height={400}
          />
        </div>
        <div className="step-text-box">
          <p className="step-number">{steps[1].number}</p>
          <h3 className="heading-tertiary">{steps[1].title}</h3>
          <p className="step-description">{steps[1].description}</p>
        </div>
      </div>
      <div className="container grid grid--2-cols grid--center-v">
        <div className="step-text-box">
          <p className="step-number">{steps[2].number}</p>
          <h3 className="heading-tertiary">{steps[2].title}</h3>
          <p className="step-description">{steps[2].description}</p>
        </div>
        <div className="step-img-box">
          <Image
            src={steps[2].image}
            className="step-img"
            alt={steps[2].imageAlt}
            width={200}
            height={400}
          />
        </div>
      </div>
    </section>
  )
}
