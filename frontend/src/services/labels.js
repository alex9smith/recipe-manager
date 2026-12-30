const categories = {
  vegan: "Vegan",
  vegetarian: "Vegetarian",
  fish: "Fish",
  meat: "Meat",
  side: "Side",
  dessert: "Dessert",
  drink: "Drink",
};

const lengths = {
  under_30: "Under 30 min",
  under_60: "Under 60 min",
  over_60: "Over 60 min",
};

export function categoryLabel(category) {
  return categories[category] ?? category;
}

export function lengthLabel(length) {
  return lengths[length] ?? length;
}

export function categoryClass(category) {
  return category in categories ? `category category-${category}` : "category";
}
