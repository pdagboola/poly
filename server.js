const app = require("./src/app");
const PORT = process.env.PORT || 3003;

app.listen(PORT, "localhost", () => {
  console.log(`🚀 Polymarket Analyzer running on http://localhost:${PORT}`);
});