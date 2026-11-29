const mongoose = require('mongoose');

module.exports = function connectDatabase() {
  return mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
};
