// Shows the user's photo, or their first letter when there is no photo.
// size is in pixels, e.g. <Avatar name="lokii" avatar={u.avatar} size={40} />
function Avatar({ name = '?', avatar = null, size = 40, className = '' }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) };

  if (avatar) {
    return (
      <img
        src={`/avatars/${avatar}`}
        alt={name}
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full object-cover ring-1 ring-sand ${className}`}
      />
    );
  }

  return (
    <div
      style={style}
      className={`flex shrink-0 items-center justify-center rounded-full bg-moss font-display font-bold text-white ${className}`}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

export default Avatar;