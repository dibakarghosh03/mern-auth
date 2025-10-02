import mongoose from "mongoose";

const connectDb = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI as string, {
            dbName: "mern-auth",
        });
        console.log("Connected to database");
    } catch (error) {
        console.error("Failed to connect to database : ", error);
    }
};

export default connectDb;