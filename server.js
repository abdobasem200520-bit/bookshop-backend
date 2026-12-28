const app = require("./app");
const connectDB = require("./config/connectDB");
const User = require("./features/users/users.model");

const PORT = process.env.PORT || 3000;

const start = async () => {
  try {
    await connectDB();
    // keep the indexes in sync with the schema (drops the old unique index on name).
    // A failure here must not stop the API from starting.
    try {
      await User.syncIndexes();
    } catch (error) {
      console.log(`Index sync skipped: ${error.message}`);
    }
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.log(`Server failed to start: ${error.message}`);
    process.exit(1);
  }
};

start();
