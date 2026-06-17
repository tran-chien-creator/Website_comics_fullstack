import React from "react";

function AdminTable({ columns, data, renderRow, currentPage }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed text-base border border-gray-200 rounded-lg overflow-hidden">
        {/* HEADER */}
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            {columns.map((col, index) => (
              <th
                key={index}
                className={`px-5 py-3.5 ${col.align || "text-left"} ${col.width || ""}`}
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>

        {/* BODY */}
        <tbody key={currentPage} className="animate-[fadeIn_0.25s_ease]">
          {data.map((item) => renderRow(item))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminTable;
