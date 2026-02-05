import Link from 'next/link'
import MealCard from '../MealCard'

const meals = [
  {
    name: 'Japanese Gyozas',
    image: '/img/meals/meal-1.jpg',
    tags: [{ name: 'Vegetarian', className: 'tag--vegetarian' }],
    calories: 650,
    nutriScore: 74,
    rating: 4.9,
    reviews: 537,
  },
  {
    name: 'Avocado Salad',
    image: '/img/meals/meal-2.jpg',
    tags: [
      { name: 'Vegan', className: 'tag--vegan' },
      { name: 'Paleo', className: 'tag--peleo' },
    ],
    calories: 400,
    nutriScore: 92,
    rating: 4.8,
    reviews: 441,
  },
]

const diets = [
  'Vegetarian',
  'Vegan',
  'Pescatarian',
  'Gluten-free',
  'Lactose-free',
  'Keto',
  'Paleo',
  'Low FODMAP',
  'Kid-friendly',
]

export default function MealsSection() {
  return (
    <section className="section-meals" id="meals">
      <div className="container">
        <span className="subheading">Meals</span>
        <h2 className="heading-secondary">
          Omnifood AI chooses from 5,000+ recipes
        </h2>
      </div>

      <div className="container grid grid--3-cols margin-bootom-md">
        {meals.map((meal) => (
          <MealCard key={meal.name} {...meal} />
        ))}

        <div className="diets">
          <h3 className="heading-tertiary">Works with any diet:</h3>
          <ul className="list">
            {diets.map((diet) => (
              <li key={diet} className="list-item">
                <svg className="list-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="30" height="30">
                  <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M416 128L192 384l-96-96"/>
                </svg>
                <span>{diet}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="container all-recipes">
        <Link href="#" className="link">
          See all recipes &rarr;
        </Link>
      </div>
    </section>
  )
}
