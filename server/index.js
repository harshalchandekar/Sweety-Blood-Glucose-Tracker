const express = require('express');
const authRoutes = require('./src/routes/auth');

const app = express();

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/readings', require('./src/routes/readings'));
app.use('/api/reports', require('./src/routes/reports'));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = app;