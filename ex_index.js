import express from "express";
import pool from "./connection.js";

const app = express()

app.use(express.json())

app.get('/api/users', async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT id, username, email FROM users"
        );
        res.status(200).json(result.rows);
    } catch (err) {
        res.status(500).json({ msg: err.message })
    }
})

app.post('/api/blog', async (req, res) => {
    try {
        const {title, content, username, password_hash} = req.body

        const author = await pool.query(
            'SELECT id FROM users WHERE username = $1 AND password_hash = $2',
            [username, password_hash]
        )

        if(!author.rowCount)
            res.status(400).json("User is not valid")

        const author_id = author.rows[0].id
        const result = await pool.query(
            "INSERT INTO blogs (title, content, author_id) VALUES ($1, $2, $3)",
            [title, content, author_id],
        )

        res.status(200).json({ message: "Blog Created successfully." })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

app.put('/api/blog/:blog_id', async(req, res) => {
    try {
        const blog_id = req.params.blog_id
        const {title, content, username, password_hash} = req.body

        const result = await pool.query(
            `
                SELECT u.id 
                FROM users u JOIN blogs b ON u.id = b.author_id
                WHERE u.username = $1 AND u.password_hash = $2 AND b.id = $3
            `,
            [username, password_hash, blog_id]
        );

        if(!result.rowCount)
            throw new Error("Information is not valid")

        await pool.query(
            `
                UPDATE blogs 
                SET title = COALESCE($1, title), content = COALESCE($2, content)
                WHERE id = $3
            `,
            [title, content, blog_id]
        )

        res.status(200).json({ message : 'Blog Updated Successfully.' })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

app.use((req, res) => {
    res.status(404).json({ message: 'Route is invalid' })
    console.log("End")
})

const PORT = 3000
app.listen(PORT, () => {
    console.log(`server is running at http://localhost:${PORT}`)
})