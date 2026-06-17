function AdminSearch({ value, onChange, placeholder }) {
  return (
    <div className="relative w-72">
      <input
        type="text"
        placeholder={placeholder}
        className="w-full border border-gray-300 rounded-lg px-4 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        value={value}
        onChange={onChange}
      />

      <svg
        className="w-5 h-5 absolute right-3 top-2.5 text-gray-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 21l-4.35-4.35M10 18a8 8 0 100-16 8 8 0 000 16z"
        />
      </svg>
    </div>
  );
}

export default AdminSearch;
