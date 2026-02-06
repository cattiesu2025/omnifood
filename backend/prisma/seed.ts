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
      description: 'Delicious pan-fried dumplings filled with vegetables and tofu',
      category: 'Asian',
      calories: 650,
      imageUrl: '/img/meals/meal-1.jpg',
      tags: JSON.stringify(['Vegetarian']),
    },
    {
      name: 'Avocado Salad',
      description: 'Fresh avocado with mixed greens, cherry tomatoes, and citrus dressing',
      category: 'Salads',
      calories: 400,
      imageUrl: '/img/meals/meal-2.jpg',
      tags: JSON.stringify(['Vegan', 'Paleo']),
    },
    {
      name: 'Grilled Salmon Bowl',
      description: 'Wild-caught salmon with quinoa, roasted vegetables, and tahini sauce',
      category: 'Bowls',
      calories: 580,
      imageUrl: null,
      tags: JSON.stringify(['Pescatarian', 'Gluten-free']),
    },
    {
      name: 'Mediterranean Wrap',
      description: 'Whole wheat wrap with hummus, falafel, fresh veggies, and tzatziki',
      category: 'Wraps',
      calories: 520,
      imageUrl: null,
      tags: JSON.stringify(['Vegetarian']),
    },
    {
      name: 'Thai Green Curry',
      description: 'Coconut milk curry with tofu, bamboo shoots, and Thai basil',
      category: 'Asian',
      calories: 480,
      imageUrl: null,
      tags: JSON.stringify(['Vegan', 'Gluten-free']),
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
