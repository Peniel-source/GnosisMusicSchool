import * as dotenv from 'dotenv'
dotenv.config()

import { PrismaClient } from '../lib/generated/prisma'

const prisma = new PrismaClient()

const blogPosts = [
  {
    slug: "child-ready-for-music-lessons",
    title: "5 Signs Your Child Is Ready for Music Lessons",
    tag: "Parenting & Music",
    image: "/blog-parenting.jpeg",
    author: "Adams Elisha",
    authorRole: "Founder & CEO, Gnosis Fundamental Music Academy",
    excerpt: "Not sure if your 4-year-old is ready for piano? Here's what developmental experts and our instructors say about the right age to start.",
    content: [
      { type: "paragraph", text: "One of the most common questions we receive from parents at Gnosis Fundamental Music Academy is: 'Is my child old enough to start music lessons?' The answer isn't simply about age — it's about readiness. And readiness looks different for every child." },
      { type: "heading", text: "1. They Show Genuine Curiosity About Music" },
      { type: "paragraph", text: "Does your child dance when a song comes on? Do they tap on surfaces, hum melodies, or ask to watch musical performances? Spontaneous engagement with sound and rhythm is one of the strongest early indicators." },
      { type: "heading", text: "2. They Can Follow Simple Instructions" },
      { type: "paragraph", text: "Music lessons require a child to listen, wait, try, and try again. If your child can follow a two-step instruction without needing constant redirection, they likely have the attention span for structured lessons." },
      { type: "heading", text: "3. They Have Developed Basic Fine Motor Control" },
      { type: "paragraph", text: "For instruments like piano or guitar, finger independence and basic coordination are essential. Watch how your child handles small objects — do they use a pincer grip?" },
      { type: "heading", text: "4. They Can Distinguish Between High and Low Sounds" },
      { type: "paragraph", text: "Pitch awareness is a core musical skill. A simple test: sing a note and ask your child to tell you if it's 'high like a bird' or 'low like a frog.'" },
      { type: "heading", text: "5. They Express a Desire to Learn" },
      { type: "paragraph", text: "Intrinsic motivation is the single greatest predictor of musical success at a young age. A child who says 'I want to play piano like the person in church' will persist through challenges." },
      { type: "quote", text: "The best time to start music lessons is when the child asks. The second best time is when they respond to music with their whole body.", author: "Adams Elisha" },
    ],
    isPublished: true,
    publishedAt: new Date("2025-04-28")
  },
  {
    slug: "practice-effectively-20-minutes",
    title: "How to Practice Effectively in Just 20 Minutes a Day",
    tag: "Practice Tips",
    image: "/blog-practice.jpeg",
    author: "Adams Elisha",
    authorRole: "Founder & CEO, Gnosis Fundamental Music Academy",
    excerpt: "Quantity isn't the secret to rapid musical progress — focused, intentional practice is. We break down the method that works for all skill levels.",
    content: [
      { type: "paragraph", text: "The most persistent myth in music education is that progress requires hours of daily practice. The truth? Twenty focused minutes will outperform ninety distracted ones — every single time." },
      { type: "heading", text: "The 20-Minute Structured Practice Block" },
      { type: "list", items: ["Warm-Up (4 minutes)", "Problem Solving (12 minutes)", "Run-Through (4 minutes)"] },
      { type: "quote", text: "A mistake practiced ten times is a habit. A correct note practiced ten times is a skill.", author: "Adams Elisha" }
    ],
    isPublished: true,
    publishedAt: new Date("2025-04-14")
  }
]

async function main() {
  console.log('Seeding CMS data...')

  // Seed Blog Posts
  for (const post of blogPosts) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: {},
      create: {
        ...post,
        content: post.content as any
      }
    })
  }

  // Seed initial Page Content for Home
  const homeContent = [
    { key: 'hero-title', content: 'Unlocking the Musician Within Every Child' },
    { key: 'hero-subtitle', content: 'World-class music education in piano, guitar, vocals, and more. Book your GH₵47 intro lesson today.' }
  ]

  for (const item of homeContent) {
    await prisma.pageContent.upsert({
      where: { pageSlug_sectionKey: { pageSlug: 'home', sectionKey: item.key } },
      update: {},
      create: {
        pageSlug: 'home',
        sectionKey: item.key,
        content: item.content
      }
    })
  }

  console.log('CMS Seed successful ✓')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
