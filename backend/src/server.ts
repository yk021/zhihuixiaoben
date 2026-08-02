import "dotenv/config";
import app from "./app.js";

const port = Number(process.env.PORT || 3010);

app.listen(port, () => {
  console.log(`zhihuixiaoben backend listening on http://localhost:${port}`);
});
