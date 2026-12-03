
const getImageUrl = (filename) =>
  filename
    ? `${import.meta.env.VITE_API_URL}/api/images/${encodeURIComponent(filename)}`
    : '';

export default getImageUrl;
