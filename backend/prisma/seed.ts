import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@omnifood.com' },
    update: { role: 'admin' },
    create: {
      email: 'admin@omnifood.com',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
    },
  })
  console.log('Created admin user:', admin.email)

  // Create sample meals
  const meals = [
    {
      name: 'Japanese Gyozas',
      description: 'Delicious pan-fried dumplings filled with vegetables and tofu, served with soy dipping sauce',
      category: 'Vegetarian',
      calories: 650,
      imageUrl: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=800&q=80',
      tags: JSON.stringify(['Vegetarian']),
    },
    {
      name: 'Avocado Salad',
      description: 'Fresh avocado with mixed greens, cherry tomatoes, and citrus dressing',
      category: 'Vegan',
      calories: 400,
      imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80',
      tags: JSON.stringify(['Vegan', 'Paleo']),
    },
    {
      name: 'Grilled Salmon Bowl',
      description: 'Wild-caught salmon with quinoa, roasted vegetables, and tahini sauce',
      category: 'Fish',
      calories: 580,
      imageUrl: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=800&q=80',
      tags: JSON.stringify(['Fish', 'Paleo']),
    },
    {
      name: 'Mediterranean Falafel Wrap',
      description: 'Whole wheat wrap with hummus, crispy falafel, fresh veggies, and tzatziki',
      category: 'Vegetarian',
      calories: 520,
      imageUrl: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=800&q=80',
      tags: JSON.stringify(['Vegetarian']),
    },
    {
      name: 'Thai Green Curry',
      description: 'Creamy coconut milk curry with tofu, bamboo shoots, and Thai basil over jasmine rice',
      category: 'Vegan',
      calories: 480,
      imageUrl: 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=800&q=80',
      tags: JSON.stringify(['Vegan']),
    },
    {
      name: 'Classic Beef Burger',
      description: 'Grass-fed beef patty with aged cheddar, caramelized onions, lettuce, and house sauce',
      category: 'Meat',
      calories: 720,
      imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80',
      tags: JSON.stringify(['Meat']),
    },
    {
      name: 'Margherita Pizza',
      description: 'Wood-fired pizza with San Marzano tomatoes, fresh mozzarella, and basil',
      category: 'Vegetarian',
      calories: 850,
      imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&q=80',
      tags: JSON.stringify(['Vegetarian']),
    },
    {
      name: 'Grilled Chicken Caesar',
      description: 'Romaine lettuce with grilled chicken breast, parmesan, croutons, and Caesar dressing',
      category: 'Meat',
      calories: 450,
      imageUrl: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=800&q=80',
      tags: JSON.stringify(['Meat']),
    },
    {
      name: 'Poke Bowl',
      description: 'Fresh ahi tuna with sushi rice, edamame, cucumber, avocado, and spicy mayo',
      category: 'Fish',
      calories: 520,
      imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80',
      tags: JSON.stringify(['Fish', 'Paleo']),
    },
    {
      name: 'Mushroom Risotto',
      description: 'Creamy arborio rice with wild mushrooms, truffle oil, and aged parmesan',
      category: 'Vegetarian',
      calories: 620,
      imageUrl: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=800&q=80',
      tags: JSON.stringify(['Vegetarian']),
    },
    {
      name: 'BBQ Pulled Pork',
      description: 'Slow-cooked pulled pork with house-made BBQ sauce, coleslaw, and pickles',
      category: 'Meat',
      calories: 680,
      imageUrl: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=800&q=80',
      tags: JSON.stringify(['Meat', 'Paleo']),
    },
    {
      name: 'Shrimp Pad Thai',
      description: 'Rice noodles with jumbo shrimp, bean sprouts, peanuts, and tamarind sauce',
      category: 'Fish',
      calories: 590,
      imageUrl: 'https://images.unsplash.com/photo-1559314809-0d155014e29e?w=800&q=80',
      tags: JSON.stringify(['Fish']),
    },
    {
      name: 'Quinoa Buddha Bowl',
      description: 'Nutrient-packed bowl with quinoa, roasted chickpeas, sweet potato, and tahini',
      category: 'Vegan',
      calories: 450,
      imageUrl: 'https://images.unsplash.com/photo-1540914124281-342587941389?w=800&q=80',
      tags: JSON.stringify(['Vegan', 'Paleo']),
    },
    {
      name: 'Beef Tacos',
      description: 'Corn tortillas with seasoned ground beef, pico de gallo, guacamole, and sour cream',
      category: 'Meat',
      calories: 540,
      imageUrl: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&q=80',
      tags: JSON.stringify(['Meat']),
    },
    {
      name: 'Spaghetti Carbonara',
      description: 'Classic Italian pasta with pancetta, egg, pecorino romano, and black pepper',
      category: 'Meat',
      calories: 750,
      imageUrl: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=800&q=80',
      tags: JSON.stringify(['Meat']),
    },
    {
      name: 'Vegetable Stir Fry',
      description: 'Wok-tossed seasonal vegetables with ginger, garlic, and sesame oil over brown rice',
      category: 'Vegan',
      calories: 380,
      imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=800&q=80',
      tags: JSON.stringify(['Vegan', 'Paleo']),
    },
    {
      name: 'Fish and Chips',
      description: 'Beer-battered cod with crispy fries, mushy peas, and tartar sauce',
      category: 'Fish',
      calories: 820,
      imageUrl: 'https://images.unsplash.com/photo-1579208030886-b937da0925dc?w=800&q=80',
      tags: JSON.stringify(['Fish']),
    },
    {
      name: 'Caprese Salad',
      description: 'Fresh buffalo mozzarella, heirloom tomatoes, basil, and balsamic glaze',
      category: 'Vegetarian',
      calories: 320,
      imageUrl: 'https://images.unsplash.com/photo-1608897013039-887f21d8c804?w=800&q=80',
      tags: JSON.stringify(['Vegetarian', 'Paleo']),
    },
    {
      name: 'Lamb Kebab Plate',
      description: 'Grilled lamb skewers with rice pilaf, grilled vegetables, and garlic sauce',
      category: 'Meat',
      calories: 680,
      imageUrl: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=800&q=80',
      tags: JSON.stringify(['Meat', 'Paleo']),
    },
    {
      name: 'Acai Bowl',
      description: 'Blended acai berries topped with granola, fresh fruits, coconut, and honey',
      category: 'Vegan',
      calories: 420,
      imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?w=800&q=80',
      tags: JSON.stringify(['Vegan']),
    },
  ]

  for (const meal of meals) {
    const id = meal.name.toLowerCase().replace(/\s/g, '-')
    await prisma.meal.upsert({
      where: { id },
      update: meal,
      create: {
        id,
        ...meal,
      },
    })
  }
  console.log('Created', meals.length, 'meals')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
