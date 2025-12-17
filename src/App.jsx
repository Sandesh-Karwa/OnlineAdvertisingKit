import { Navigate, Route, Routes } from "react-router-dom";
import CampaignListPage from "./pages/CampaignListPage/CampaignListPage.jsx";
import DashboardPage from "./pages/DashboardPage/DashboardPage.jsx";
import "./App.css";

function App() {
  return (
    <div className="appShell">
      <main className="appMain" role="main">
        <Routes>
          <Route path="/" element={<Navigate to="/campaigns" replace />} />
          <Route path="/campaigns" element={<CampaignListPage />} />
          <Route path="/dashboard/:cid" element={<DashboardPage />} />
          <Route path="*" element={<Navigate to="/campaigns" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
