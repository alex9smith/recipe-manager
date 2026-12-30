import { lengths } from "../../services/labels";

function LengthFilter({ selectedLength, setSelectedLength }) {
  return (
    <select
      id="length-filter"
      name="length-filter"
      value={selectedLength}
      onChange={(e) => setSelectedLength(e.target.value)}
      className="input"
      aria-label="Length"
    >
      <option value="all">Length</option>
      {Object.entries(lengths).map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );
}

export default LengthFilter;
