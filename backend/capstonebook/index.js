import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import axios from "axios";

const app = express();
const port = 3000;
 
 const db = new pg.Client({
   user: "postgres",
   host: "localhost",
   database: "books database",
   password: "swarnaK@123",
   port: 5432,
 });
 db.connect();
 app.get("/add", (req, res) => {
  res.render("add.ejs");
});

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.post("/add",async(req,res)=>{
  const title = req.body.title;
  const author = req.body.author;
  const rating = req.body.rating;
  const date_read = req.body.date_read;
  const notes = req.body.notes;
   
  try {

    // 1. Call the API
    const result = await axios.get(
      `https://openlibrary.org/search.json?q=${title}`
    );

    // 2. Get cover id from API response
    const coverId = result.data.docs[0].cover_i;

    // 3. Create image URL
    const coverUrl = `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`;

    // 4. Save everything in PostgreSQL
    
    await db.query(
  "INSERT INTO books (title, author, rating, notes, date_read, cover_url) VALUES ($1,$2,$3,$4,$5,$6)",
  [title, author, rating, notes, date_read, coverUrl]
);
    

    res.redirect("/");

  } catch (error) {
    console.log(error);
  }
});
app.get("/edit/:id", async (req, res) => {
  const id = req.params.id;

  const result = await db.query(
    "SELECT * FROM books WHERE id = $1",
    [id]
  );

  res.render("edit.ejs", {
    book: result.rows[0]
  });
});
app.post("/edit", async (req, res) => {
  const id = req.body.id;
  const title = req.body.title;
  const author = req.body.author;
  const rating = req.body.rating;
  const notes = req.body.notes;

  await db.query(
    "UPDATE books SET title=$1, author=$2, rating=$3, notes=$4 WHERE id=$5",
    [title, author, rating, notes, id]
  );

  res.redirect("/");
});
app.post("/delete", async (req, res) => {
  const id = req.body.id;

  try {
    await db.query("DELETE FROM books WHERE id = $1", [id]);
    res.redirect("/");
  } catch (error) {
    console.log(error);
  }
});
app.get("/", async (req, res) => {
  const sort = req.query.sort;

  let query = "SELECT * FROM books";

  if (sort === "rating") {
    query += " ORDER BY rating DESC";
  } 
  else if (sort === "date") {
    query += " ORDER BY date_read DESC";
  } 
  else if (sort === "title") {
    query += " ORDER BY title ASC";
  }

  const result = await db.query(query);

  res.render("index.ejs", {
    books: result.rows,
  });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

