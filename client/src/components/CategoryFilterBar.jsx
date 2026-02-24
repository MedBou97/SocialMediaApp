import { useState } from "react";

const CategoryFilterBar = () => {
  const initialCategories = [
    { name: "General", emoji: "" },
    { name: "SOTD", emoji: "🍊" },
    { name: "Q&A", emoji: "🧑‍🤝‍🧑" },
    { name: "Collection Pic", emoji: "📷" },
    { name: "New Releases & Reviews", emoji: "📝" },
  ];

  const extraCategories = [
    { name: "Favorites", emoji: "⭐" },
    { name: "Deals", emoji: "💸" },
    { name: "Fragrance Talk", emoji: "💬" },
    { name: "Discussions", emoji: "🗨️" },
    { name: "Suggestions", emoji: "💡" },
  ];

  const [activeCategory, setActiveCategory] = useState("All");
  const [showMore, setShowMore] = useState(false);

  const handleCategoryClick = (category) => {
    if (category === "More") {
      setShowMore(!showMore);
    } else {
      setActiveCategory(category);
    }
  };

  return (
    <div className="flex flex-col gap-2 mb-3">
      {/* First row */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {initialCategories.map((cat) => (
          <button
            key={cat.name}
            onClick={() => handleCategoryClick(cat.name)}
            className={`flex items-center gap-1 px-3 py-2.5 rounded-full border text-sm tracking-wider font-semibold whitespace-nowrap transition ${
              activeCategory === cat.name
                ? "bg-gray-300 border-gray-400"
                : "bg-white border-gray-300 hover:bg-gray-100"
            }`}
          >
            {cat.name}
            {cat.emoji && <span>{cat.emoji}</span>}
          </button>
        ))}
        <button
          onClick={() => setShowMore(!showMore)}
          className="flex items-center gap-1 px-3 py-2.5 rounded-full border text-sm tracking-wider font-semibold whitespace-nowrap bg-white border-gray-300 hover:bg-gray-100 transition"
        >
          {showMore ? "Hide" : "More..."}
        </button>
      </div>

      {/* Expanded row */}
      {showMore && (
        <div className="flex gap-2 flex-wrap">
          {extraCategories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => handleCategoryClick(cat.name)}
              className={`flex items-center gap-1 px-3 py-2.5 rounded-full border text-sm tracking-wider font-semibold whitespace-nowrap transition ${
                activeCategory === cat.name
                  ? "bg-gray-300 border-gray-400"
                  : "bg-white border-gray-300 hover:bg-gray-100"
              }`}
            >
              {cat.name}
              {cat.emoji && <span>{cat.emoji}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryFilterBar;
