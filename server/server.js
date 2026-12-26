require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');
const { init } = require('./src/socket');

connectDB()
  .then(() => {
    const server = app.listen(process.env.PORT, () => console.log('Server running'));
    init(server);
  })
  .catch(err => { console.error(err); process.exit(1); });