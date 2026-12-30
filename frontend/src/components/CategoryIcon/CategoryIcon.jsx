import {
  CakeSlice,
  Carrot,
  CupSoda,
  Drumstick,
  Fish,
  Leaf,
  Salad,
} from "lucide-react";

const icons = {
  vegan: Leaf,
  vegetarian: Carrot,
  fish: Fish,
  meat: Drumstick,
  side: Salad,
  dessert: CakeSlice,
  drink: CupSoda,
};

function CategoryIcon({ category, className }) {
  const Icon = icons[category];
  return Icon ? (
    <Icon size={20} className={className} aria-hidden="true" />
  ) : null;
}

export default CategoryIcon;
