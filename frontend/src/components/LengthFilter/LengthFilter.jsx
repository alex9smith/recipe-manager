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
      <option value="under_30">Under 30 minutes</option>
      <option value="under_60">Under 60 minutes</option>
      <option value="over_60">Over 60 minutes</option>
    </select>
  );
}

export default LengthFilter;
