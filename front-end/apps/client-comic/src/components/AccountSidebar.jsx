import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  User,
  ShoppingCart,
  ShieldCheck,
  MessageSquare,
  Heart,
} from "lucide-react";

const AccountSidebar = () => {
  const location = useLocation();

  const menuItems = [
    {
      path: "/user/profile",
      label: "Tài khoản",
      icon: User,
    },
    {
      path: "/user/order-histories",
      label: "Lịch sử đơn hàng",
      icon: ShoppingCart,
      matchPaths: ["/user/order-histories", "/user/order"],
    },
    {
      path: "/user/change-password",
      label: "Mật khẩu",
      icon: ShieldCheck,
    },
    {
      path: "/user/my-comments",
      label: "Bình luận của tôi",
      icon: MessageSquare,
    },
    {
      path: "/user/wishlist",
      label: "Truyện yêu thích",
      icon: Heart,
    },
  ];

  return (
    <aside className="w-full md:w-[260px] flex-shrink-0 bg-white rounded-md shadow-sm h-fit pb-4">
      <nav className="flex flex-col pt-4">
        {menuItems.map((item, index) => {
          const isActive = item.matchPaths
            ? item.matchPaths.some((path) => location.pathname.startsWith(path))
            : location.pathname.startsWith(item.path);
          const Icon = item.icon;

          return (
            <Link
              key={index}
              to={item.path}
              className={`flex items-center px-6 py-3.5 border-l-4 transition
                ${
                  isActive
                    ? "bg-gray-100 text-blue-600 border-l-blue-600 font-medium"
                    : "text-gray-500 border-l-transparent hover:bg-gray-50 hover:text-gray-800"
                }
                ${index !== 0 ? "border-t border-gray-100" : ""}
              `}
            >
              <Icon
                className={`w-5 h-5 mr-3 ${
                  isActive ? "text-blue-600" : "text-gray-500"
                }`}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};

export default AccountSidebar;
