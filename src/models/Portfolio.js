import connectDB from '@/lib/db'

class Portfolio {
  static async createTable() {
    const pool = await connectDB()
    await pool.query(`
      CREATE TABLE IF NOT EXISTS portfolios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_name VARCHAR(200) NOT NULL,
        slug VARCHAR(255) NOT NULL UNIQUE,
        description VARCHAR(1000) NOT NULL,
        detailed_description TEXT DEFAULT NULL,
        image_url VARCHAR(500) NOT NULL,
        additional_images JSON DEFAULT NULL,
        demo_link VARCHAR(500) DEFAULT NULL,
        repo_link VARCHAR(500) DEFAULT NULL,
        tags JSON DEFAULT NULL,
        category ENUM('web-development', 'mobile-development', 'full-stack', 'ui-ux-design', 'backend', 'frontend', 'other') DEFAULT 'web-development',
        technologies JSON DEFAULT NULL,
        client_name VARCHAR(100) DEFAULT NULL,
        client_link VARCHAR(500) DEFAULT NULL,
        project_type ENUM('personal', 'freelance', 'commercial', 'open-source', 'educational') DEFAULT 'personal',
        status ENUM('planning', 'in-progress', 'completed', 'on-hold', 'archived') DEFAULT 'completed',
        featured BOOLEAN DEFAULT FALSE,
        is_active BOOLEAN DEFAULT TRUE,
        order_index INT DEFAULT 0,
        start_date DATETIME DEFAULT NULL,
        end_date DATETIME DEFAULT NULL,
        duration_months INT DEFAULT NULL,
        team_size INT DEFAULT NULL,
        role VARCHAR(100) DEFAULT NULL,
        achievements JSON DEFAULT NULL,
        challenges JSON DEFAULT NULL,
        seo_title VARCHAR(60) DEFAULT NULL,
        seo_description VARCHAR(160) DEFAULT NULL,
        seo_keywords JSON DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_slug (slug),
        INDEX idx_category_active (category, is_active),
        INDEX idx_featured_order (featured, order_index),
        INDEX idx_status_active (status, is_active),
        INDEX idx_created_at (created_at),
        INDEX idx_order_index (order_index),
        FULLTEXT INDEX idx_search (project_name, description)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)
  }

  static async create(portfolioData) {
    const pool = await connectDB()
    const {
      project_name,
      slug,
      description,
      detailed_description = null,
      image_url,
      additional_images = [],
      demo_link = null,
      repo_link = null,
      tags = [],
      category = 'web-development',
      technologies = [],
      client_name = null,
      client_link = null,
      project_type = 'personal',
      status = 'completed',
      featured = false,
      is_active = true,
      order_index = 0,
      start_date = null,
      end_date = null,
      duration_months = null,
      team_size = null,
      role = null,
      achievements = [],
      challenges = [],
      seo_title = null,
      seo_description = null,
      seo_keywords = []
    } = portfolioData

    // Auto-generate slug if not provided
    const finalSlug = slug || project_name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-')

    // Auto-generate SEO title if not provided
    const finalSeoTitle = seo_title || project_name

    // Auto-generate SEO description if not provided
    const finalSeoDescription = seo_description || (description.length > 160 ? description.substring(0, 157) + '...' : description)

    const [result] = await pool.query(
      `INSERT INTO portfolios (project_name, slug, description, detailed_description, image_url, additional_images, demo_link, repo_link, tags, category, technologies, client_name, client_link, project_type, status, featured, is_active, order_index, start_date, end_date, duration_months, team_size, role, achievements, challenges, seo_title, seo_description, seo_keywords) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        project_name,
        finalSlug,
        description,
        detailed_description,
        image_url,
        JSON.stringify(additional_images),
        demo_link,
        repo_link,
        JSON.stringify(tags),
        category,
        JSON.stringify(technologies),
        client_name,
        client_link,
        project_type,
        status,
        featured,
        is_active,
        order_index,
        start_date,
        end_date,
        duration_months,
        team_size,
        role,
        JSON.stringify(achievements),
        JSON.stringify(challenges),
        finalSeoTitle,
        finalSeoDescription,
        JSON.stringify(seo_keywords)
      ]
    )

    return this.findById(result.insertId)
  }

  static async findById(id) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      'SELECT * FROM portfolios WHERE id = ?',
      [id]
    )
    const portfolio = rows[0] || null
    if (portfolio) {
      portfolio.additional_images = JSON.parse(portfolio.additional_images || '[]')
      portfolio.tags = JSON.parse(portfolio.tags || '[]')
      portfolio.technologies = JSON.parse(portfolio.technologies || '[]')
      portfolio.achievements = JSON.parse(portfolio.achievements || '[]')
      portfolio.challenges = JSON.parse(portfolio.challenges || '[]')
      portfolio.seo_keywords = JSON.parse(portfolio.seo_keywords || '[]')
    }
    return portfolio
  }

  static async findBySlug(slug) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      'SELECT * FROM portfolios WHERE slug = ?',
      [slug]
    )
    const portfolio = rows[0] || null
    if (portfolio) {
      portfolio.additional_images = JSON.parse(portfolio.additional_images || '[]')
      portfolio.tags = JSON.parse(portfolio.tags || '[]')
      portfolio.technologies = JSON.parse(portfolio.technologies || '[]')
      portfolio.achievements = JSON.parse(portfolio.achievements || '[]')
      portfolio.challenges = JSON.parse(portfolio.challenges || '[]')
      portfolio.seo_keywords = JSON.parse(portfolio.seo_keywords || '[]')
    }
    return portfolio
  }

  static async findActive(options = {}) {
    const pool = await connectDB()
    const { limit = 20, offset = 0 } = options

    const [rows] = await pool.query(
      'SELECT * FROM portfolios WHERE is_active = TRUE ORDER BY order_index ASC, created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    )
    return rows.map(portfolio => ({
      ...portfolio,
      additional_images: JSON.parse(portfolio.additional_images || '[]'),
      tags: JSON.parse(portfolio.tags || '[]'),
      technologies: JSON.parse(portfolio.technologies || '[]'),
      achievements: JSON.parse(portfolio.achievements || '[]'),
      challenges: JSON.parse(portfolio.challenges || '[]'),
      seo_keywords: JSON.parse(portfolio.seo_keywords || '[]')
    }))
  }

  static async findFeatured(limit = 6) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      'SELECT * FROM portfolios WHERE featured = TRUE AND is_active = TRUE AND status = "completed" ORDER BY order_index ASC, created_at DESC LIMIT ?',
      [limit]
    )
    return rows.map(portfolio => ({
      ...portfolio,
      additional_images: JSON.parse(portfolio.additional_images || '[]'),
      tags: JSON.parse(portfolio.tags || '[]'),
      technologies: JSON.parse(portfolio.technologies || '[]'),
      achievements: JSON.parse(portfolio.achievements || '[]'),
      challenges: JSON.parse(portfolio.challenges || '[]'),
      seo_keywords: JSON.parse(portfolio.seo_keywords || '[]')
    }))
  }

  static async findByCategory(category, options = {}) {
    const pool = await connectDB()
    const { limit = 20, status = 'completed' } = options

    const [rows] = await pool.query(
      'SELECT * FROM portfolios WHERE category = ? AND status = ? AND is_active = TRUE ORDER BY order_index ASC, created_at DESC LIMIT ?',
      [category, status, limit]
    )
    return rows.map(portfolio => ({
      ...portfolio,
      additional_images: JSON.parse(portfolio.additional_images || '[]'),
      tags: JSON.parse(portfolio.tags || '[]'),
      technologies: JSON.parse(portfolio.technologies || '[]'),
      achievements: JSON.parse(portfolio.achievements || '[]'),
      challenges: JSON.parse(portfolio.challenges || '[]'),
      seo_keywords: JSON.parse(portfolio.seo_keywords || '[]')
    }))
  }

  static async searchProjects(query, options = {}) {
    const pool = await connectDB()
    const { limit = 20, category, tags } = options

    let searchQuery = `
      SELECT *, MATCH(project_name, description) AGAINST(? IN NATURAL LANGUAGE MODE) as relevance
      FROM portfolios 
      WHERE is_active = TRUE AND MATCH(project_name, description) AGAINST(? IN NATURAL LANGUAGE MODE)
    `
    const values = [query, query]

    if (category) {
      searchQuery += ' AND category = ?'
      values.push(category)
    }

    if (tags && tags.length > 0) {
      searchQuery += ' AND JSON_CONTAINS(tags, ?)'
      values.push(JSON.stringify(tags))
    }

    searchQuery += ' ORDER BY relevance DESC, order_index ASC LIMIT ?'
    values.push(limit)

    const [rows] = await pool.query(searchQuery, values)
    return rows.map(portfolio => ({
      ...portfolio,
      additional_images: JSON.parse(portfolio.additional_images || '[]'),
      tags: JSON.parse(portfolio.tags || '[]'),
      technologies: JSON.parse(portfolio.technologies || '[]'),
      achievements: JSON.parse(portfolio.achievements || '[]'),
      challenges: JSON.parse(portfolio.challenges || '[]'),
      seo_keywords: JSON.parse(portfolio.seo_keywords || '[]')
    }))
  }

  static async findByTechnology(technology, options = {}) {
    const pool = await connectDB()
    const { limit = 20 } = options

    const [rows] = await pool.query(
      `SELECT * FROM portfolios 
       WHERE is_active = TRUE AND JSON_CONTAINS(technologies, JSON_OBJECT('name', ?))
       ORDER BY order_index ASC, created_at DESC 
       LIMIT ?`,
      [technology, limit]
    )
    return rows.map(portfolio => ({
      ...portfolio,
      additional_images: JSON.parse(portfolio.additional_images || '[]'),
      tags: JSON.parse(portfolio.tags || '[]'),
      technologies: JSON.parse(portfolio.technologies || '[]'),
      achievements: JSON.parse(portfolio.achievements || '[]'),
      challenges: JSON.parse(portfolio.challenges || '[]'),
      seo_keywords: JSON.parse(portfolio.seo_keywords || '[]')
    }))
  }

  static async getStatistics() {
    const pool = await connectDB()
    const [rows] = await pool.query(
      `SELECT category, COUNT(*) as count, 
       SUM(CASE WHEN featured = TRUE THEN 1 ELSE 0 END) as featuredCount,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completedCount
       FROM portfolios 
       WHERE is_active = TRUE 
       GROUP BY category 
       ORDER BY count DESC`
    )
    return rows
  }

  static async update(id, updateData) {
    const pool = await connectDB()
    const { additional_images, tags, technologies, achievements, challenges, seo_keywords, ...data } = updateData

    let query = 'UPDATE portfolios SET '
    const values = []
    const updates = []

    for (const [key, value] of Object.entries(data)) {
      updates.push(`${key} = ?`)
      values.push(value)
    }

    if (additional_images) {
      updates.push('additional_images = ?')
      values.push(JSON.stringify(additional_images))
    }

    if (tags) {
      updates.push('tags = ?')
      values.push(JSON.stringify(tags))
    }

    if (technologies) {
      updates.push('technologies = ?')
      values.push(JSON.stringify(technologies))
    }

    if (achievements) {
      updates.push('achievements = ?')
      values.push(JSON.stringify(achievements))
    }

    if (challenges) {
      updates.push('challenges = ?')
      values.push(JSON.stringify(challenges))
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
    await pool.query('DELETE FROM portfolios WHERE id = ?', [id])
  }

  static async toggleFeatured(id) {
    const pool = await connectDB()
    await pool.query('UPDATE portfolios SET featured = NOT featured WHERE id = ?', [id])
    return this.findById(id)
  }

  static async count(options = {}) {
    const pool = await connectDB()
    const { status, category, is_active } = options

    let query = 'SELECT COUNT(*) as count FROM portfolios'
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

    if (is_active !== undefined) {
      conditions.push('is_active = ?')
      values.push(is_active)
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ')
    }

    const [rows] = await pool.query(query, values)
    return rows[0].count
  }
}

export default Portfolio
