/**
 * Revenue Statistics API
 * Handles all API calls for revenue reports and Excel exports
 */

const API_BASE = "http://localhost:5000/api/stats";

/**
 * Fetch revenue statistics
 * @param {Object} params - Query parameters
 * @param {string} params.from - Start date (yyyy-mm-dd)
 * @param {string} params.to - End date (yyyy-mm-dd)
 * @param {string} params.range - Range type ("year" | "h1" | "h2")
 * @returns {Promise<Object>} Revenue stats and chart data
 */
export const fetchRevenueStats = async (params = {}) => {
  try {
    const queryParams = new URLSearchParams();

    if (params.from) queryParams.append("from", params.from);
    if (params.to) queryParams.append("to", params.to);
    if (params.range && !params.from && !params.to) {
      queryParams.append("range", params.range);
    }

    const url = `${API_BASE}/revenue${queryParams.toString() ? "?" + queryParams.toString() : ""}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to fetch revenue stats:", error);
    throw error;
  }
};

/**
 * Export revenue report to Excel
 * @param {Object} params - Query parameters (same as fetchRevenueStats)
 * @returns {Promise<void>} Downloads Excel file
 */
export const exportRevenueToExcel = async (params = {}) => {
  try {
    const queryParams = new URLSearchParams();

    if (params.from) queryParams.append("from", params.from);
    if (params.to) queryParams.append("to", params.to);
    if (params.range && !params.from && !params.to) {
      queryParams.append("range", params.range);
    }

    const url = `${API_BASE}/revenue/export${queryParams.toString() ? "?" + queryParams.toString() : ""}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Export error: ${response.status}`);
    }

    // Get filename from header
    const contentDisposition = response.headers.get("content-disposition");
    let filename = "revenue-report.xlsx";
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="([^"]+)"/);
      if (match) filename = match[1];
    }

    // Download file
    const blob = await response.blob();
    const url_blob = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url_blob;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url_blob);
  } catch (error) {
    console.error("Failed to export revenue report:", error);
    throw error;
  }
};
