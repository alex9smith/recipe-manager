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
      <option value="vegan">Vegan</option>
      <option value="vegetarian">Vegetarian</option>
      <option value="fish">Fish</option>
      <option value="meat">Meat</option>
      <option value="side">Sides</option>
      <option value="dessert">Dessert</option>
      <option value="drink">Drink</option>
    </select>
  );
}

export default CategoryFilter;
