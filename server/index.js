/**
 * index.js - HTTP Server Entry Point
 */

const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const { app } = createApp();

app.listen(PORT, () => {
  console.log(`ApexWorkforce server running at http://localhost:${PORT}`);
});
