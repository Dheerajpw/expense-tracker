function Notification({ notification }) {
  if (!notification) {
    return null;
  }

  return (
    <div className={`notification ${notification.status}`}>
      <strong>{notification.title}</strong>
      <p>{notification.message}</p>
    </div>
  );
}

export default Notification;