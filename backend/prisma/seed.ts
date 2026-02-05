import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@omnifood.com' },
    update: {},
    create: {
      email: 'admin@omnifood.com',
      passwordHash: adminPassword,
      name: 'Admin User',
      role: 'ADMIN',
    },
  })
  console.log('Created admin user:', admin.email)

  // Create sample meals
  const meals = [
    {
      name: 'Japanese Gyozas',
      description: 'Delicious pan-fried dumplings filled with vegetables and tofu',
      calories: 650,
      nutriScore: 74,
      imageUrl: '/img/meals/meal-1.jpg',
      tags: ['Vegetarian'],
      price: 12.99,
    },
    {
      name: 'Avocado Salad',
      description: 'Fresh avocado with mixed greens, cherry tomatoes, and citrus dressing',
      calories: 400,
      nutriScore: 92,
      imageUrl: '/img/meals/meal-2.jpg',
      tags: ['Vegan', 'Paleo'],
      price: 10.99,
    },
    {
      name: 'Grilled Salmon Bowl',
      description: 'Wild-caught salmon with quinoa, roasted vegetables, and tahini sauce',
      calories: 580,
      nutriScore: 88,
      imageUrl: null,
      tags: ['Pescatarian', 'Gluten-free'],
      price: 15.99,
    },
    {
      name: 'Mediterranean Wrap',
      description: 'Whole wheat wrap with hummus, falafel, fresh veggies, and tzatziki',
      calories: 520,
      nutriScore: 82,
      imageUrl: null,
      tags: ['Vegetarian'],
      price: 11.99,
    },
    {
      name: 'Thai Green Curry',
      description: 'Coconut milk curry with tofu, bamboo shoots, and Thai basil',
      calories: 480,
      nutriScore: 78,
      imageUrl: null,
      tags: ['Vegan', 'Gluten-free'],
      price: 13.99,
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
