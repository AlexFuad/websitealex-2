import connectDB from '@/lib/db'

class Blog {
  static async createTable() {
    const pool = await connectDB()
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blogs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        slug VARCHAR(255) NOT NULL UNIQUE,
        content TEXT NOT NULL,
        excerpt VARCHAR(500) NOT NULL,
        tags JSON DEFAULT NULL,
        category ENUM('web-development', 'react', 'javascript', 'design', 'tutorial', 'news', 'other') NOT NULL,
        seo_title VARCHAR(60) DEFAULT NULL,
        seo_description VARCHAR(160) DEFAULT NULL,
        seo_keywords JSON DEFAULT NULL,
        og_image VARCHAR(500) DEFAULT NULL,
        image_url VARCHAR(500) NOT NULL,
        author_id INT NOT NULL,
        status ENUM('draft', 'published', 'archived') DEFAULT 'draft',
        featured BOOLEAN DEFAULT FALSE,
        read_time INT DEFAULT NULL,
        view_count INT DEFAULT 0,
        like_count INT DEFAULT 0,
        published_at DATETIME DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_slug (slug),
        INDEX idx_category_status (category, status),
        INDEX idx_author (author_id),
        INDEX idx_created_at (created_at),
        INDEX idx_published_at (published_at),
        INDEX idx_featured_published (featured, published_at),
        FULLTEXT INDEX idx_search (title, content, excerpt)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)
  }

  static async create(blogData) {
    const pool = await connectDB()
    const {
      title,
      slug,
      content,
      excerpt,
      tags = [],
      category,
      seo_title = null,
      seo_description = null,
      seo_keywords = [],
      og_image = null,
      image_url,
      author_id,
      status = 'draft',
      featured = false,
      read_time = null,
      published_at = null
    } = blogData

    // Auto-generate slug if not provided
    const finalSlug = slug || title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-')

    // Auto-generate SEO title if not provided
    const finalSeoTitle = seo_title || title

    // Auto-generate SEO description if not provided
    const finalSeoDescription = seo_description || (excerpt.length > 160 ? excerpt.substring(0, 157) + '...' : excerpt)

    // Set published_at if status is published and not provided
    const finalPublishedAt = (status === 'published' && !published_at) ? new Date() : published_at

    const [result] = await pool.query(
      `INSERT INTO blogs (title, slug, content, excerpt, tags, category, seo_title, seo_description, seo_keywords, og_image, image_url, author_id, status, featured, read_time, published_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        finalSlug,
        content,
        excerpt,
        JSON.stringify(tags),
        category,
        finalSeoTitle,
        finalSeoDescription,
        JSON.stringify(seo_keywords),
        og_image,
        image_url,
        author_id,
        status,
        featured,
        read_time,
        finalPublishedAt
      ]
    )

    return this.findById(result.insertId)
  }

  static async findById(id) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      `SELECT b.*, u.username as author_username, u.profile_image as author_profile_image 
       FROM blogs b 
       LEFT JOIN users u ON b.author_id = u.id 
       WHERE b.id = ?`,
      [id]
    )
    const blog = rows[0] || null
    if (blog) {
      blog.tags = JSON.parse(blog.tags || '[]')
      blog.seo_keywords = JSON.parse(blog.seo_keywords || '[]')
    }
    return blog
  }

  static async findBySlug(slug) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      `SELECT b.*, u.username as author_username, u.profile_image as author_profile_image 
       FROM blogs b 
       LEFT JOIN users u ON b.author_id = u.id 
       WHERE b.slug = ?`,
      [slug]
    )
    const blog = rows[0] || null
    if (blog) {
      blog.tags = JSON.parse(blog.tags || '[]')
      blog.seo_keywords = JSON.parse(blog.seo_keywords || '[]')
    }
    return blog
  }

  static async findPublished(options = {}) {
    const pool = await connectDB()
    const { limit = 10, offset = 0, category } = options

    let query = `
      SELECT b.*, u.username as author_username, u.profile_image as author_profile_image 
      FROM blogs b 
      LEFT JOIN users u ON b.author_id = u.id 
      WHERE b.status = 'published'
    `
    const values = []

    if (category) {
      query += ' AND b.category = ?'
      values.push(category)
    }

    query += ' ORDER BY b.published_at DESC LIMIT ? OFFSET ?'
    values.push(limit, offset)

    const [rows] = await pool.query(query, values)
    return rows.map(blog => ({
      ...blog,
      tags: JSON.parse(blog.tags || '[]'),
      seo_keywords: JSON.parse(blog.seo_keywords || '[]')
    }))
  }

  static async findFeatured(limit = 5) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      `SELECT b.*, u.username as author_username, u.profile_image as author_profile_image 
       FROM blogs b 
       LEFT JOIN users u ON b.author_id = u.id 
       WHERE b.featured = TRUE AND b.status = 'published'
       ORDER BY b.published_at DESC 
       LIMIT ?`,
      [limit]
    )
    return rows.map(blog => ({
      ...blog,
      tags: JSON.parse(blog.tags || '[]'),
      seo_keywords: JSON.parse(blog.seo_keywords || '[]')
    }))
  }

  static async searchBlogs(query, options = {}) {
    const pool = await connectDB()
    const { limit = 10, page = 1, category } = options
    const offset = (page - 1) * limit

    let searchQuery = `
      SELECT b.*, u.username as author_username, u.profile_image as author_profile_image,
             MATCH(b.title, b.content, b.excerpt) AGAINST(? IN NATURAL LANGUAGE MODE) as relevance
      FROM blogs b 
      LEFT JOIN users u ON b.author_id = u.id 
      WHERE b.status = 'published' AND MATCH(b.title, b.content, b.excerpt) AGAINST(? IN NATURAL LANGUAGE MODE)
    `
    const values = [query, query]

    if (category) {
      searchQuery += ' AND b.category = ?'
      values.push(category)
    }

    searchQuery += ' ORDER BY relevance DESC, b.published_at DESC LIMIT ? OFFSET ?'
    values.push(limit, offset)

    const [rows] = await pool.query(searchQuery, values)
    return rows.map(blog => ({
      ...blog,
      tags: JSON.parse(blog.tags || '[]'),
      seo_keywords: JSON.parse(blog.seo_keywords || '[]')
    }))
  }

  static async update(id, updateData) {
    const pool = await connectDB()
    const { tags, seo_keywords, ...data } = updateData

    let query = 'UPDATE blogs SET '
    const values = []
    const updates = []

    for (const [key, value] of Object.entries(data)) {
      updates.push(`${key} = ?`)
      values.push(value)
    }

    if (tags) {
      updates.push('tags = ?')
      values.push(JSON.stringify(tags))
    }

    if (seo_keywords) {
      updates.push('seo_keywords = ?')
      values.push(JSON.stringify(seo_keywords))
    }

    query += updates.join(', ') + ' WHERE id = ?'
    values.push(id)

    await pool.query(query, values)
    return this.findById(id)
  }

  static async delete(id) {
    const pool = await connectDB()
    await pool.query('DELETE FROM blogs WHERE id = ?', [id])
  }

  static async incrementViews(id) {
    const pool = await connectDB()
    await pool.query('UPDATE blogs SET view_count = view_count + 1 WHERE id = ?', [id])
  }

  static async incrementLikes(id) {
    const pool = await connectDB()
    await pool.query('UPDATE blogs SET like_count = like_count + 1 WHERE id = ?', [id])
  }

  static async publish(id) {
    const pool = await connectDB()
    await pool.query(
      'UPDATE blogs SET status = ?, published_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['published', id]
    )
    return this.findById(id)
  }

  static async count(options = {}) {
    const pool = await connectDB()
    const { status, category } = options

    let query = 'SELECT COUNT(*) as count FROM blogs'
    const values = []
    const conditions = []

    if (status) {
      conditions.push('status = ?')
      values.push(status)
    }

    if (category) {
      conditions.push('category = ?')
      values.push(category)
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ')
    }

    const [rows] = await pool.query(query, values)
    return rows[0].count
  }
}

export default Blog
