import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import "../../../index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />

      {/* Toast Message */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: "12px",
            background: "#1e293b",
            color: "#fff",
            fontSize: "16px",
            padding: "14px 18px", // khoảng cách lớn hơn
            minWidth: "260px", // khung to hơn
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>,
);
