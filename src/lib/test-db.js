import connectDB from './db.js'
import { User, Blog, Skill, Portfolio } from '../models/index.js'

async function testDatabase() {
  try {
    console.log('Testing database connection and models...')
    
    // Test database connection
    await connectDB()
    console.log('Database connected successfully!')
    
    // Test User model
    console.log('\nTesting User model...')
    const testUser = await User.create({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
      profile_image: 'https://example.com/avatar.jpg'
    })
    console.log('User created:', testUser.username)
    
    // Test Blog model
    console.log('\nTesting Blog model...')
    const testBlog = await Blog.create({
      title: 'Test Blog Post',
      slug: 'test-blog-post',
      content: '<p>This is a test blog post content</p>',
      excerpt: 'This is a test excerpt',
      tags: ['test', 'blog'],
      category: 'web-development',
      image_url: 'https://example.com/blog-image.jpg',
      author_id: testUser.id
    })
    console.log('Blog created:', testBlog.title)
    
    // Test Skill model
    console.log('\nTesting Skill model...')
    const testSkill = await Skill.create({
      name: 'React',
      category: 'Frontend',
      level: 85,
      icon_name: 'react',
      description: 'React JavaScript library',
      years_experience: 3
    })
    console.log('Skill created:', testSkill.name)
    console.log('Proficiency level:', testSkill.proficiency_level)
    
    // Test Portfolio model
    console.log('\nTesting Portfolio model...')
    const testPortfolio = await Portfolio.create({
      project_name: 'Test Project',
      slug: 'test-project',
      description: 'This is a test project description',
      image_url: 'https://example.com/project-image.jpg',
      demo_link: 'https://demo.example.com',
      repo_link: 'https://github.com/example/project',
      tags: ['test', 'project'],
      category: 'web-development',
      technologies: [
        { name: 'React', level: 'advanced' },
        { name: 'Node.js', level: 'intermediate' }
      ]
    })
    console.log('Portfolio created:', testPortfolio.project_name)
    
    console.log('\nAll model tests completed successfully!')
    console.log('Database and models are ready for use.')
    
  } catch (error) {
    console.error('Database test failed:', error.message)
    console.error('Please check your MySQL connection and configuration.')
  }
}

// Run the test if this file is executed directly
if (process.argv[1] === new URL(import.meta.url).pathname) {
  testDatabase()
}

export default testDatabase
