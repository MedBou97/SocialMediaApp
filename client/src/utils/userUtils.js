export function isUserOnline(id, onlineUsers) {
  return Array.isArray(onlineUsers) && onlineUsers.includes(id);
}
