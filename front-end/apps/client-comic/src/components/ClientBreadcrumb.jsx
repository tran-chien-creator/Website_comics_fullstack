import { Link, useLocation } from "react-router-dom";

export function BreadcrumbBanner({ title, background }) {
  const location = useLocation();

  const paths = location.pathname.split("/").filter(Boolean);

  return (
    <div
      className="w-full h-[180px] md:h-[220px] lg:h-[260px] relative flex items-center justify-center text-white"
      style={{
        backgroundImage: `url(${background})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* overlay */}
      <div className="absolute inset-0 bg-black/50" />

      <div className="relative z-10 text-center">
        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-2">
          {title}
        </h1>

        <div className="flex items-center justify-center gap-2 text-sm">
          <Link to="/" className="hover:underline">
            Trang chủ
          </Link>

          {paths.map((path, index) => {
            const route = `/${paths.slice(0, index + 1).join("/")}`;

            return (
              <span key={route} className="flex items-center gap-2">
                <span>/</span>
                <Link to={route} className="hover:underline capitalize">
                  {path.replace(/-/g, " ")}
                </Link>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
