export function watchStock(refresh: () => Promise<void>) {
  const update = () => {
    if (!document.hidden) void refresh();
  };
  const timer = window.setInterval(update, 30000);
  document.addEventListener('visibilitychange', update);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', update);
  };
}
