import express from "express";
import cors from "cors";
import packageRoutes from "./modules/package/package.route.js";

const app = express();
app.use("/api/packages", packageRoutes);

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("CaterPro Server is Running!");
});

export default app;