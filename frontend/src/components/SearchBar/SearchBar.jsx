import Icon from "../Icon/Icon";

function SearchBar({ searchText, onSearchTextChange }) {
  return (
    <div className="search-bar">
      <Icon name="search" size={16} />
      <input
        type="text"
        className="input"
        aria-label="Search recipes"
        placeholder="Search recipes"
        value={searchText}
        onChange={(e) => onSearchTextChange(e.target.value)}
      />
    </div>
  );
}

export default SearchBar;
