import http from "http";
import pool from "./connection.js";

const server = http.createServer(async (req, res) => {
    const { method, url } = req;
    res.setHeader("Content-Type", "application/json");

    // get all users
    if (url === "/api/users" && method === "GET") {
        try {
            const result = await pool.query(
                "SELECT id, username, email FROM users",
            );
            res.statusCode = 200;
            res.end(JSON.stringify(result.rows));
        } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err.message }));
        }
        console.log("User is fetched" + res.statusCode + res.statusMessage)
    }

    // create a blog by user
    else if (url === "/api/blog" && method === "POST") {
        let body = "";

        req.on("data", (chunk) => {
            body += chunk.toString();
        });

        req.on("end", async () => {
            try {
                const { title, content, username, password_hash } = JSON.parse(body);

                const author = await pool.query(
                    "SELECT id FROM users WHERE username = $1 AND password_hash = $2",
                    [username, password_hash]
                );

                if(!author.rowCount){
                    throw new Error("User is not valid")
                }

                const author_id = author.rows[0].id
                const result = await pool.query(
                    "INSERT INTO blogs (title, content, author_id) VALUES ($1, $2, $3)",
                    [title, content, author_id],
                );
                
                res.statusCode = 200;
                res.end(
                    JSON.stringify({
                        message: "Blog Created successfully.",
                    }),
                );
            } catch (err) {
                res.statusCode = 500;
                res.end(JSON.stringify({ error: err.message }));
            }
        });
        console.log("Blog is created " + res.statusCode + res.statusMessage)
    } 
    
    // update the blog
    else if(url.startsWith('/api/blog/') && method === 'PUT'){
        const blog_id = url.split('/')[3]

        let body = "";

        req.on("data", (chunk) => {
            body += chunk.toString();
        });

        req.on("end", async ()=> {
            try {
                const { title, content, username, password_hash } = JSON.parse(body);

                const result = await pool.query(
                    `SELECT u.id 
                        FROM users u JOIN blogs b ON u.id = b.author_id
                        WHERE u.username = $1 AND u.password_hash = $2 AND b.id = $3
                    `,
                    [username, password_hash, blog_id]
                );

                if(!result.rowCount){
                    throw new Error("User is not valid")
                }

                await pool.query(
                    "UPDATE blogs SET title = COALESCE($1, title), content = COALESCE($2, content) WHERE id = $3",
                    [title, content, blog_id],
                );
                res.statusCode = 200;
                res.end(
                    JSON.stringify({
                        message: "Blog Updated successfully.",
                    }),
                );
            } catch (err) {
                res.statusCode = 500;
                res.end(JSON.stringify({ error: err.message }));
            }
        })
    }
    
    else {
        res.statusCode = 404;
        res.end(JSON.stringify({ message: "Route not found" }));
    }
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
