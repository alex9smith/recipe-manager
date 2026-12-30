import { difficulties } from "../../services/labels";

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
      {Object.entries(difficulties).map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );
}

export default DifficultyFilter;
