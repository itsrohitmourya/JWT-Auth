import express from 'express'
import dotenv from 'dotenv'
import cros from 'cors'
import db from './utils/db.js'

// import all routes
import userRoutes from './routes/user.routes.js'
import cookieParser from 'cookie-parser'

dotenv.config()

const app = express()
const Port = process.env.PORT || 3000

app.use(cros({
    origin: process.env.BASE_URL,
    methods : ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}))
app.use(express.json())
app.use(express.urlencoded({extended:'true'}))
app.use(cookieParser())

db()

//user routes 
app.use("/api/v1/users", userRoutes)

app.listen(Port, ()=>{
    console.log("The app is listening on port:", Port)
})