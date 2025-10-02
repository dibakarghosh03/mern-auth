import express from 'express';
import dotenv from 'dotenv';
import connectDb from './config/db';
import userRouter from './routes/user.route';
import expressMongoSanitize from '@exortek/express-mongo-sanitize';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import initRedis from './config/redis';
import authRouter from './routes/auth.route';

dotenv.config();

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
}))
app.use(expressMongoSanitize());

app.use("/api/v1/users", userRouter);
app.use("/api/v1/auth", authRouter);

(async () => {
    await connectDb();
    initRedis();
})();

const port = process.env.PORT || 5000;

app.listen(port, () => {
    console.log(`Server is running on port: ${port}`);
});
