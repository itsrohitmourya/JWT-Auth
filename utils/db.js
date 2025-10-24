import mongoose from "mongoose";

const db = ()=>{
    mongoose.connect(process.env.MONGO_URL)
    .then(()=>{
        console.log("Database is connected")
    })
    .catch((err)=>{
        console.log("Error in connecting DB")
    })
}

export default db