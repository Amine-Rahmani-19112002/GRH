
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

// Initialisation Express
const app = express();

// Importation des routes
const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const positionRoutes = require("./routes/positionRoutes");
const userRoutes = require("./routes/userRoutes");
const absenceRoutes = require("./routes/absenceRoutes");
const dashboardRoutes =require("./routes/dashboardRoutes");




// Autoriser les requêtes depuis React
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
}));

// Lire les données JSON envoyées par le frontend
app.use(express.json());

// Lire les données envoyées sous forme URL-encoded
app.use(express.urlencoded({ extended: true }));

// 2. Routes
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/positions", positionRoutes);
app.use("/api/users", userRoutes);
app.use("/api/absences", absenceRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Route de test
app.get("/", (req, res) => {
  res.status(200).json({
    message: "API Gestion RH opérationnelle"
  });
});



// 3. Connexion à MongoDB et démarrage du serveur
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Connexion MongoDB réussie");

    // Démarrage du serveur
    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Serveur lancé sur http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Erreur MongoDB :", error.message);
    process.exit(1);
  });
