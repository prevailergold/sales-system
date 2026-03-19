import React from "react";

const Navbar: React.FC = () => {
  return (
    <nav className="bg-red-500 text-white p-4 flex justify-between">
      <h1 className="font-bold text-xl">Sales Management</h1>
      <ul className="flex gap-4">
        <li>Home</li>
        <li>Products</li>
        <li>Sales</li>
        <li>Users</li>
      </ul>
    </nav>
  );
};

export default Navbar;
