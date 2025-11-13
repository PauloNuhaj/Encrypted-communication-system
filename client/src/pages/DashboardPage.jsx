import React, { useEffect, useState } from "react";
import api from "../utils/api";
import { FaEnvelope, FaFileAlt, FaUsers } from "react-icons/fa";
import "./Dashboard.css";

const Dashboard = () => {
  const [stats, setStats] = useState({ messageCount: 0, fileCount: 0, userCount: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get("/dashboard/stats");
        setStats(data);
      } catch (err) {
        console.error("Error fetching dashboard stats:", err);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="dashboard-wrapper">
      <h1>Dashboard</h1>
      <p>Mirësevjen! 🛡️</p>
      <div className="card-container">
        <div className="stat-card">
          <FaEnvelope className="icon" />
          <h3>Mesazhe</h3>
          <p>{stats.messageCount}</p>
        </div>
        <div className="stat-card">
          <FaFileAlt className="icon" />
          <h3>Skedarë</h3>
          <p>{stats.fileCount}</p>
        </div>
        <div className="stat-card">
          <FaUsers className="icon" />
          <h3>Përdorues</h3>
          <p>{stats.userCount}</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;