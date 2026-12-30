import { categories } from "../../services/labels";

function CategoryFilter({ selectedCategory, setSelectedCategory }) {
  return (
    <select
      id="category-filter"
      name="category-filter"
      value={selectedCategory}
      onChange={(e) => setSelectedCategory(e.target.value)}
      className="input"
      aria-label="Category"
    >
      <option value="all">Category</option>
      {Object.entries(categories).map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );
}

export default CategoryFilter;
