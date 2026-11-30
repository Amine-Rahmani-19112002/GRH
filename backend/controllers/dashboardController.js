const Employee = require("../models/Employee");
const Leave = require("../models/Leave");
const Absence = require("../models/Absence");
const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(
      now.getFullYear(), now.getMonth(), 1
    );
    const startOfNextMonth = new Date(
      now.getFullYear(), now.getMonth() + 1, 1
    );
    const totalEmployees =
      await Employee.countDocuments();
    const activeEmployees =
      await Employee.countDocuments({ statut: "Actif" });
    const inactiveEmployees =
      await Employee.countDocuments({ statut: "Inactif" });
    const pendingLeaves =
      await Leave.countDocuments({ statut: "En attente" });
    const approvedLeaves =
      await Leave.countDocuments({ statut: "Approuvé" });
    const absencesThisMonth =
      await Absence.countDocuments({
        type: "Absence",
        date: { $gte: startOfMonth, $lt: startOfNextMonth }
      });
    const delaysThisMonth =
      await Absence.countDocuments({
        type: "Retard",
        date: { $gte: startOfMonth, $lt: startOfNextMonth }
      });
    const unjustifiedAbsences =
      await Absence.countDocuments({
        type: "Absence",
        justifiee: false,
        date: { $gte: startOfMonth, $lt: startOfNextMonth }
      });
    const employeesByDepartment =
      await Employee.aggregate([
        {
          $group: {
            _id: "$departement",
            total: { $sum: 1 }
          }
        },
        { $sort: { total: -1 } }
      ]);
    const absencesByType =
      await Absence.aggregate([
        {
          $match: {
            date: { $gte: startOfMonth, $lt: startOfNextMonth }
          }
        },
        {
          $group: {
            _id: "$type",
            total: { $sum: 1 }
          }
        }
      ]);
    res.json({
      cards: {
        totalEmployees,
        activeEmployees,
        inactiveEmployees,
        pendingLeaves,
        approvedLeaves,
        absencesThisMonth,
        delaysThisMonth,
        unjustifiedAbsences
      },
      employeesByDepartment:
        employeesByDepartment.map(x => ({
          name: x._id || "Non défini",
          value: x.total
        })),
      absencesByType:
        absencesByType.map(x => ({
          name: x._id,
          value: x.total
        }))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
module.exports = { getDashboardStats };