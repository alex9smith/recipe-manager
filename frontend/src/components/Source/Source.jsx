function Source({ source }) {
  let content;
  switch (source.type) {
    case "website":
      content = source.address ? (
        <a href={source.address} target="_blank" rel="noopener noreferrer">
          Recipe link
        </a>
      ) : (
        "Website, no address saved"
      );
      break;
    case "book":
      content = `${source.title}, page ${source.page}`;
      break;
    default:
      console.error(`Recipe source type "${source.type}" not recognised`);
      content = "No source found";
      break;
  }
  return <div>{content}</div>;
}

export default Source;
