const express = require("express");
const connectToDb = require("./config/connectToDb");
require("dotenv").config();


const app=express()

connectToDb()

app.use(express.json())

app.use("/api/auth/user", require("./routes/authRouter"));


const PORT = process.env.PORT || 8000;
app.listen(PORT, () =>
  console.log(
    `Server is running in ${process.env.NODE_ENV} mode on port ${PORT}`
  )
);