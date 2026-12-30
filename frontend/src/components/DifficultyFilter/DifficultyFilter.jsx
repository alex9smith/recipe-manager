function DifficultyFilter({ selectedDifficulty, setSelectedDifficulty }) {
  return (
    <select
      id="difficulty-filter"
      name="difficulty-filter"
      value={selectedDifficulty}
      onChange={(e) => setSelectedDifficulty(e.target.value)}
      className="input"
      aria-label="Difficulty"
    >
      <option value="all">Difficulty</option>
      <option value="easy">Easy</option>
      <option value="medium">Medium</option>
      <option value="hard">Hard</option>
    </select>
  );
}

export default DifficultyFilter;
