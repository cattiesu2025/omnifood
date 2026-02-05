import Image from 'next/image'

interface MealCardProps {
  name: string
  image: string
  tags: { name: string; className: string }[]
  calories: number
  nutriScore: number
  rating: number
  reviews: number
}

export default function MealCard({
  name,
  image,
  tags,
  calories,
  nutriScore,
  rating,
  reviews,
}: MealCardProps) {
  return (
    <div className="meal">
      <Image src={image} alt={name} className="meal-img" width={400} height={300} />
      <div className="meal-content">
        <div className="meal-tags">
          {tags.map((tag) => (
            <span key={tag.name} className={`tag ${tag.className}`}>
              {tag.name}
            </span>
          ))}
        </div>
        <p className="meal-title">{name}</p>
        <ul className="meal-attributes">
          <li className="meal-attribute">
            <svg className="meal-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24">
              <path d="M112 320c0-93 124-165 96-272 66 0 192 96 192 272a144 144 0 01-288 0z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32"/>
            </svg>
            <span><strong>{calories}</strong> calories</span>
          </li>
          <li className="meal-attribute">
            <svg className="meal-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24">
              <path d="M256 80c-8.66 0-16.58 7.36-16 16l8 216a8 8 0 008 8h0a8 8 0 008-8l8-216c.58-8.64-7.34-16-16-16z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32"/>
            </svg>
            <span>NutriScore &reg; <strong>{nutriScore}</strong></span>
          </li>
          <li className="meal-attribute">
            <svg className="meal-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24">
              <path d="M480 208H308L256 48l-52 160H32l140 112-56 172 140-100 140 100-56-172z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="32"/>
            </svg>
            <span><strong>{rating}</strong> rating ({reviews})</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
