function Ingredients({ recipe }) {
  return (
    <ul className="ingredients">
      {recipe.ingredients.map((ingredient, index) => (
        <li key={index}>{ingredient}</li>
      ))}
    </ul>
  );
}

export default Ingredients;
